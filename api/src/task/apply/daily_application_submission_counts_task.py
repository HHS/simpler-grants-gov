import logging
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

import click
from sqlalchemy import func, select

import src.adapters.db as db
import src.adapters.newrelic.events as nr_events
from src.adapters.db import flask_db
from src.constants.lookup_constants import ApplicationStatus, JobType
from src.db.models.competition_models import Application
from src.db.models.foreign.application import VAllApplications
from src.task.ecs_background_task import ecs_background_task
from src.task.task import Task
from src.task.task_blueprint import task_blueprint

logger = logging.getLogger(__name__)

EASTERN_TZ = ZoneInfo("America/New_York")

NR_EVENT_TYPE = "DailySubmissionCount"

# Workspace-based channels use the first-validated-per-workspace de-dup strategy.
WORKSPACE_CHANNELS = frozenset({"Workspace", "Workspace (Mobile)"})

# S2S and PDF channels: count validated rows directly (no de-dup applied yet).
# S2S de-dup strategy (org+competition pair) is tracked in a separate spike.
RAW_COUNT_CHANNELS = frozenset({"S2S", "Third Party S2S", "PDF"})


class DailyApplicationSubmissionCountsTask(Task):
    """
    Counts application submissions by channel for a target date and emits one
    LegacySubmissionCount New Relic event per channel.

    Data sources:
    - Legacy Grants.gov: V_ALL_APPLICATIONS via FDW (Workspace, Workspace Mobile, S2S, PDF)
    - Simpler: local applications table (webform)

    S2S de-dup (org+competition pair) is intentionally deferred to a spike ticket.
    NR emit failures propagate and fail the job so the job completion alert fires.
    """

    def __init__(self, db_session: db.Session, target_date: date | None = None) -> None:
        super().__init__(db_session)
        self.target_date = (
            target_date
            if target_date is not None
            else (datetime.now(tz=EASTERN_TZ) - timedelta(days=1)).date()
        )

    def run_task(self) -> None:
        self._count_legacy_submissions()
        self._count_simpler_submissions()

    # ------------------------------------------------------------------
    # Legacy (FDW)
    # ------------------------------------------------------------------

    def _count_legacy_submissions(self) -> None:
        """
        Orchestrates all legacy channel counts. Builds Eastern date strings directly
        from target_date and passes them to each channel-specific helper.
        """
        # datereceived is stored as a YYYYMMDDHHMMSS string in Oracle.
        # target_date is already Eastern, so no conversion needed.
        # YYYYMMDD prefix comparison is chronologically correct and covers the full day.
        window_start = self.target_date.strftime("%Y%m%d")
        window_end = (self.target_date + timedelta(days=1)).strftime("%Y%m%d")

        self._count_webform_channels(window_start, window_end)
        self._count_raw_channels(window_start, window_end)

    def _count_webform_channels(self, window_start: str, window_end: str) -> None:
        """
        Counts Workspace and Workspace (Mobile) in a single FDW query, emitting a
        separate NR event per channel.

        De-dup: rank all validated rows per workspace_id by datereceived across both
        channels. Only the first-ever validation (rn=1) is kept, regardless of channel.
        The outer query then filters to workspaces whose first-ever validation falls
        within the target window, grouped by submission_method for per-channel counts.

        This prevents double-counting workspaces that validated via both channels at
        different times — such a workspace counts only once, under the channel of its
        first validation.
        """
        first_validated = (
            select(
                VAllApplications.workspace_id,
                VAllApplications.submission_method,
                VAllApplications.datereceived,
                func.row_number()
                .over(
                    partition_by=VAllApplications.workspace_id,
                    order_by=VAllApplications.datereceived,
                )
                .label("rn"),
            )
            .where(
                VAllApplications.submission_method.in_(WORKSPACE_CHANNELS),
                VAllApplications.status == "Validated",
                VAllApplications.workspace_id.is_not(None),
            )
            .subquery()
        )

        stmt = (
            select(
                first_validated.c.submission_method,
                func.count().label("submission_count"),
            )
            .where(
                first_validated.c.rn == 1,
                first_validated.c.datereceived >= window_start,
                first_validated.c.datereceived < window_end,
            )
            .group_by(first_validated.c.submission_method)
        )

        with self.db_session.begin():
            rows = self.db_session.execute(stmt).all()

        counts_by_channel = {row.submission_method: int(row.submission_count) for row in rows}
        for channel in WORKSPACE_CHANNELS:
            count = counts_by_channel.get(channel, 0)
            self._emit_nr_event(source="legacy", channel=channel, count=count)
            self.increment(f"legacy.{channel}.count", count)

    def _count_raw_channels(self, window_start: str, window_end: str) -> None:
        """
        Counts validated submissions for S2S, Third Party S2S, and PDF channels in a
        single FDW query grouped by submission_method. No de-dup applied.
        """
        stmt = (
            select(
                VAllApplications.submission_method,
                func.count(VAllApplications.processid).label("submission_count"),
            )
            .where(
                VAllApplications.submission_method.in_(RAW_COUNT_CHANNELS),
                VAllApplications.status == "Validated",
                VAllApplications.datereceived >= window_start,
                VAllApplications.datereceived < window_end,
            )
            .group_by(VAllApplications.submission_method)
        )
        with self.db_session.begin():
            rows = self.db_session.execute(stmt).all()

        counts_by_channel = {row.submission_method: int(row.submission_count) for row in rows}
        for channel in RAW_COUNT_CHANNELS:
            count = counts_by_channel.get(channel, 0)
            self._emit_nr_event(source="legacy", channel=channel, count=count)
            self.increment(f"legacy.{channel}.count", count)

    # ------------------------------------------------------------------
    # Simpler webform
    # ------------------------------------------------------------------

    def _count_simpler_submissions(self) -> None:
        """
        Counts Simpler webform submissions (application_status = accepted) for the target date.

        application_status = 'accepted' means the submission package was successfully
        built and stored in S3 (XML generated, manifest created, zip complete).
        Using 'submitted' would include applications still in-flight, which would overcount.

        target_date is Eastern; UTC boundaries are derived here since submitted_at is a UTC column.
        """
        utc_start = datetime.combine(self.target_date, time.min, tzinfo=EASTERN_TZ).astimezone(
            timezone.utc
        )
        utc_end = datetime.combine(
            self.target_date + timedelta(days=1), time.min, tzinfo=EASTERN_TZ
        ).astimezone(timezone.utc)
        with self.db_session.begin():
            stmt = select(func.count(Application.application_id)).where(
                Application.application_status == ApplicationStatus.ACCEPTED,
                Application.submitted_at >= utc_start,
                Application.submitted_at < utc_end,
            )
            count = int(self.db_session.execute(stmt).scalar_one() or 0)
        self._emit_nr_event(source="simpler", channel="webform", count=count)
        self.increment("simpler.webform.count", count)

    # ------------------------------------------------------------------
    # New Relic emission
    # ------------------------------------------------------------------

    def _emit_nr_event(self, *, source: str, channel: str, count: int) -> None:
        """
        Emit one LegacySubmissionCount event to New Relic.
        Logs the full payload before emitting so the data is recoverable from NR Logs
        if the custom event fails. Re-raises on failure so the job fails and the
        job completion alert fires.
        """
        payload = {
            "source": source,
            "channel": channel,
            "count": count,
            "submission_date": int(self.target_date.strftime("%Y%m%d")),
        }
        logger.info("Emitting NR event", extra={"event_type": NR_EVENT_TYPE, **payload})
        nr_events.record_custom_event(NR_EVENT_TYPE, payload)


# ------------------------------------------------------------------
# CLI entrypoint
# ------------------------------------------------------------------


@task_blueprint.cli.command(
    "daily-application-submission-counts",
    help="Count Grants.gov and Simpler webform submissions by channel and emit to New Relic.",
)
@click.option(
    "--target-date",
    type=click.DateTime(formats=["%Y-%m-%d"]),
    default=None,
    help="Date to count submissions for in YYYY-MM-DD format (Eastern time). Defaults to yesterday Eastern.",
)
@flask_db.with_db_session()
@ecs_background_task(task_name=JobType.DAILY_APPLICATION_SUBMISSION_COUNTS)
def daily_application_submission_counts(
    db_session: db.Session, target_date: datetime | None
) -> None:
    DailyApplicationSubmissionCountsTask(
        db_session, target_date.date() if target_date is not None else None
    ).run()
