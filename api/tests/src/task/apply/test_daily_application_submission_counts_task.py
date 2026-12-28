from datetime import date, datetime, timezone
from unittest.mock import patch

import pytest
from freezegun import freeze_time
from sqlalchemy import text

from src.constants.lookup_constants import ApplicationStatus
from src.db.models.competition_models import Application
from src.task.apply.daily_application_submission_counts_task import (
    NR_EVENT_TYPE,
    DailyApplicationSubmissionCountsTask,
)
from tests.conftest import BaseTestClass
from tests.lib.db_testing import cascade_delete_from_db_table
from tests.src.db.models.factories import ApplicationFactory, ForeignVAllApplicationsFactory

TARGET_DATE = date(2026, 11, 30)
TARGET_DATE_EASTERN = TARGET_DATE.strftime(
    "%Y%m%d"
)  # Oracle YYYYMMDD format for datereceived values

PATCH_NR = "src.task.apply.daily_application_submission_counts_task.nr_events.record_custom_event"


def task(db_session, target_date=TARGET_DATE):
    return DailyApplicationSubmissionCountsTask(db_session, target_date)


def validated_nr_event(mock_emit, expected: dict, event_type: str = NR_EVENT_TYPE) -> None:
    """Assert that a specific NR event was emitted with the given payload.

    Automatically merges ``submission_date`` from TARGET_DATE if not supplied.
    Looks up the emitted event by channel and compares the full payload.

    Example::

        validated_nr_event(mock_emit, {"source": "legacy", "channel": "Workspace", "count": 1})
    """
    full_expected = {"submission_date": int(TARGET_DATE.strftime("%Y%m%d")), **expected}
    calls_by_channel: dict[str, tuple[str, dict]] = {
        args[1]["channel"]: (args[0], args[1]) for args, _ in mock_emit.call_args_list
    }
    channel = full_expected["channel"]
    assert channel in calls_by_channel, (
        f"No NR event emitted for channel {channel!r}. "
        f"Emitted channels: {list(calls_by_channel)}"
    )
    actual_event_type, actual_payload = calls_by_channel[channel]
    assert actual_event_type == event_type
    assert actual_payload == full_expected


class TestDailyApplicationSubmissionCountsTask(BaseTestClass):
    @pytest.fixture(autouse=True)
    def truncate_tables(self, db_session, test_foreign_schema, enable_factory_create):
        """Clean legacy and Simpler application tables before each test."""
        db_session.execute(text(f"TRUNCATE TABLE {test_foreign_schema}.v_all_applications"))
        cascade_delete_from_db_table(db_session, Application)
        db_session.commit()

    # ------------------------------------------------------------------
    # Webform (Workspace / Workspace Mobile) — de-dup
    # ------------------------------------------------------------------

    def test_workspace_counts_validated_submission(self, db_session, enable_factory_create):
        ForeignVAllApplicationsFactory.create(
            submission_method="Workspace",
            status="Validated",
            datereceived=f"{TARGET_DATE_EASTERN}100000",
        )
        with patch(PATCH_NR) as mock_emit:
            task(db_session).run()

        validated_nr_event(
            mock_emit,
            {
                "source": "legacy",
                "channel": "Workspace",
                "count": 1,
            },
        )

    def test_workspace_deduplicates_resubmissions(self, db_session, enable_factory_create):
        """Same workspace_id submitted twice — should count as 1."""
        ForeignVAllApplicationsFactory.create(
            submission_method="Workspace",
            status="Validated",
            workspace_id="WS-001",
            datereceived=f"{TARGET_DATE_EASTERN}080000",
        )
        ForeignVAllApplicationsFactory.create(
            submission_method="Workspace",
            status="Validated",
            workspace_id="WS-001",
            datereceived=f"{TARGET_DATE_EASTERN}090000",
        )
        with patch(PATCH_NR) as mock_emit:
            task(db_session).run()

        validated_nr_event(
            mock_emit,
            {
                "source": "legacy",
                "channel": "Workspace",
                "count": 1,
            },
        )

    def test_workspace_counts_separate_workspaces_separately(
        self, db_session, enable_factory_create
    ):
        """Two different workspaces each validated once — should count as 2."""
        ForeignVAllApplicationsFactory.create(
            submission_method="Workspace",
            status="Validated",
            workspace_id="WS-A",
            datereceived=f"{TARGET_DATE_EASTERN}080000",
        )
        ForeignVAllApplicationsFactory.create(
            submission_method="Workspace",
            status="Validated",
            workspace_id="WS-B",
            datereceived=f"{TARGET_DATE_EASTERN}090000",
        )
        with patch(PATCH_NR) as mock_emit:
            task(db_session).run()

        validated_nr_event(
            mock_emit,
            {
                "source": "legacy",
                "channel": "Workspace",
                "count": 2,
            },
        )

    def test_workspace_excludes_non_validated_status(self, db_session, enable_factory_create):
        ForeignVAllApplicationsFactory.create(
            submission_method="Workspace",
            status="Received",
            datereceived=f"{TARGET_DATE_EASTERN}100000",
        )
        with patch(PATCH_NR) as mock_emit:
            task(db_session).run()

        validated_nr_event(
            mock_emit,
            {
                "source": "legacy",
                "channel": "Workspace",
                "count": 0,
            },
        )

    @pytest.mark.parametrize(
        "datereceived, expected_count",
        [
            pytest.param("20261129235959", 0, id="before_window_nov29_23:59"),
            pytest.param("20261130000000", 1, id="window_start_nov30_00:00"),
            pytest.param("20261130120000", 1, id="mid_window_nov30_12:00"),
            pytest.param("20261130235959", 1, id="window_end_nov30_23:59"),
            pytest.param("20261201000000", 0, id="after_window_dec1_00:00"),
        ],
    )
    def test_workspace_window_boundaries(
        self, db_session, enable_factory_create, datereceived, expected_count
    ):
        """Workspace channel respects Eastern midnight boundaries for TARGET_DATE."""
        ForeignVAllApplicationsFactory.create(
            submission_method="Workspace",
            status="Validated",
            datereceived=datereceived,
        )
        with patch(PATCH_NR) as mock_emit:
            task(db_session).run()

        validated_nr_event(
            mock_emit,
            {
                "source": "legacy",
                "channel": "Workspace",
                "count": expected_count,
            },
        )

    def test_workspace_does_not_recount_resubmission_validated_on_target_date(
        self, db_session, enable_factory_create
    ):
        """
        Workspace first validated on Nov 29, then resubmitted and re-validated on Nov 30.
        Should NOT be counted on Nov 30 — its first validated date was Nov 29.
        """
        ForeignVAllApplicationsFactory.create(
            submission_method="Workspace",
            status="Validated",
            workspace_id="WS-RESUB",
            datereceived="20261129100000",  # first validated — Nov 29
        )
        ForeignVAllApplicationsFactory.create(
            submission_method="Workspace",
            status="Validated",
            workspace_id="WS-RESUB",
            datereceived=f"{TARGET_DATE_EASTERN}110000",  # resubmission — Nov 30
        )
        with patch(PATCH_NR) as mock_emit:
            task(db_session).run()

        validated_nr_event(
            mock_emit,
            {
                "source": "legacy",
                "channel": "Workspace",
                "count": 0,
            },
        )

    def test_workspace_counts_first_validation_after_prior_error(
        self, db_session, enable_factory_create
    ):
        """
        Workspace errored on Nov 29 (non-Validated), then successfully validated on Nov 30.
        Should count on Nov 30 — that is its first validated date.
        """
        ForeignVAllApplicationsFactory.create(
            submission_method="Workspace",
            status="Received",  # errored / not validated
            workspace_id="WS-RETRY",
            datereceived="20261129100000",
        )
        ForeignVAllApplicationsFactory.create(
            submission_method="Workspace",
            status="Validated",
            workspace_id="WS-RETRY",
            datereceived=f"{TARGET_DATE_EASTERN}110000",  # first validated date
        )
        with patch(PATCH_NR) as mock_emit:
            task(db_session).run()

        validated_nr_event(
            mock_emit,
            {
                "source": "legacy",
                "channel": "Workspace",
                "count": 1,
            },
        )

    def test_workspace_mobile_counted_separately(self, db_session, enable_factory_create):
        ForeignVAllApplicationsFactory.create(
            submission_method="Workspace",
            status="Validated",
            workspace_id="WS-DESKTOP",
            datereceived=f"{TARGET_DATE_EASTERN}100000",
        )
        ForeignVAllApplicationsFactory.create(
            submission_method="Workspace (Mobile)",
            status="Validated",
            workspace_id="WS-MOBILE",
            datereceived=f"{TARGET_DATE_EASTERN}110000",
        )
        with patch(PATCH_NR) as mock_emit:
            task(db_session).run()

        validated_nr_event(
            mock_emit,
            {
                "source": "legacy",
                "channel": "Workspace",
                "count": 1,
            },
        )
        validated_nr_event(
            mock_emit,
            {
                "source": "legacy",
                "channel": "Workspace (Mobile)",
                "count": 1,
            },
        )

    def test_workspace_does_not_recount_resubmission_via_different_channel(
        self, db_session, enable_factory_create
    ):
        """
        Workspace first validated via Workspace on Nov 29, then validated via
        Workspace (Mobile) on Nov 30. Should NOT count on Nov 30 — its first-ever
        validation was Nov 29 regardless of channel.
        """
        ForeignVAllApplicationsFactory.create(
            submission_method="Workspace",
            status="Validated",
            workspace_id="WS-CROSS",
            datereceived="20261129100000",  # first ever — Nov 29 via Workspace
        )
        ForeignVAllApplicationsFactory.create(
            submission_method="Workspace (Mobile)",
            status="Validated",
            workspace_id="WS-CROSS",
            datereceived=f"{TARGET_DATE_EASTERN}110000",  # Nov 30 via Mobile
        )
        with patch(PATCH_NR) as mock_emit:
            task(db_session).run()

        validated_nr_event(
            mock_emit,
            {"source": "legacy", "channel": "Workspace", "count": 0},
        )
        validated_nr_event(
            mock_emit,
            {"source": "legacy", "channel": "Workspace (Mobile)", "count": 0},
        )

    def test_workspace_emits_zero_when_no_submissions(self, db_session, enable_factory_create):
        """Zero-count events should still be emitted to keep NR time series continuous."""
        with patch(PATCH_NR) as mock_emit:
            task(db_session).run()

        validated_nr_event(
            mock_emit,
            {
                "source": "legacy",
                "channel": "Workspace",
                "count": 0,
            },
        )
        validated_nr_event(
            mock_emit,
            {
                "source": "legacy",
                "channel": "Workspace (Mobile)",
                "count": 0,
            },
        )

    # ------------------------------------------------------------------
    # Raw channels (S2S, Third Party S2S, PDF)
    # ------------------------------------------------------------------

    @pytest.mark.parametrize("channel", ["S2S", "Third Party S2S", "PDF"])
    def test_raw_channel_counts_validated_submissions(
        self, db_session, enable_factory_create, channel
    ):
        """Each raw channel counts validated rows directly — no de-dup applied."""
        ForeignVAllApplicationsFactory.create(
            submission_method=channel,
            status="Validated",
            workspace_id=None,
            datereceived=f"{TARGET_DATE_EASTERN}100000",
        )
        ForeignVAllApplicationsFactory.create(
            submission_method=channel,
            status="Validated",
            workspace_id=None,
            datereceived=f"{TARGET_DATE_EASTERN}110000",
        )
        with patch(PATCH_NR) as mock_emit:
            task(db_session).run()

        validated_nr_event(
            mock_emit,
            {
                "source": "legacy",
                "channel": channel,
                "count": 2,
            },
        )

    # ------------------------------------------------------------------
    # Simpler webform
    # ------------------------------------------------------------------

    @pytest.mark.parametrize("status", [ApplicationStatus.SUBMITTED, ApplicationStatus.IN_PROGRESS])
    def test_simpler_excludes_non_accepted_statuses(
        self, db_session, enable_factory_create, status
    ):
        """Only ACCEPTED applications count; SUBMITTED and IN_PROGRESS are excluded."""
        ApplicationFactory.create(
            application_status=status,
            submitted_at=datetime(2026, 11, 30, 10, 0, 0, tzinfo=timezone.utc),
        )
        with patch(PATCH_NR) as mock_emit:
            task(db_session).run()

        validated_nr_event(
            mock_emit,
            {
                "source": "simpler",
                "channel": "webform",
                "count": 0,
            },
        )

    @pytest.mark.parametrize(
        "submitted_at, expected_count",
        [
            pytest.param(
                datetime(2026, 11, 30, 4, 59, 0, tzinfo=timezone.utc),
                0,
                id="before_window_04:59_utc",
            ),
            pytest.param(
                datetime(2026, 11, 30, 5, 0, 0, tzinfo=timezone.utc), 1, id="window_start_05:00_utc"
            ),
            pytest.param(
                datetime(2026, 11, 30, 10, 0, 0, tzinfo=timezone.utc), 1, id="mid_window_10:00_utc"
            ),
            pytest.param(
                datetime(2026, 12, 1, 4, 59, 59, tzinfo=timezone.utc),
                1,
                id="window_end_04:59_utc_dec1",
            ),
            pytest.param(
                datetime(2026, 12, 1, 5, 0, 0, tzinfo=timezone.utc),
                0,
                id="after_window_05:00_utc_dec1",
            ),
        ],
    )
    def test_simpler_utc_window_boundaries(
        self, db_session, enable_factory_create, submitted_at, expected_count
    ):
        """Simpler webform respects UTC boundaries derived from Eastern midnight for TARGET_DATE."""
        ApplicationFactory.create(
            application_status=ApplicationStatus.ACCEPTED,
            submitted_at=submitted_at,
        )
        with patch(PATCH_NR) as mock_emit:
            task(db_session).run()

        validated_nr_event(
            mock_emit,
            {
                "source": "simpler",
                "channel": "webform",
                "count": expected_count,
            },
        )

    # ------------------------------------------------------------------
    # NR event shape
    # ------------------------------------------------------------------

    def test_nr_event_shape(self, db_session, enable_factory_create):
        with patch(PATCH_NR) as mock_emit:
            task(db_session).run()

        for call in mock_emit.call_args_list:
            event_type, payload = call[0]
            assert event_type == NR_EVENT_TYPE
            assert set(payload.keys()) == {"source", "channel", "count", "submission_date"}
            assert payload["submission_date"] == int(TARGET_DATE.strftime("%Y%m%d"))

    @freeze_time("2026-11-30 10:00:00+00:00")  # 05:00 Eastern on Nov 30 — yesterday is Nov 29
    def test_default_target_date_is_yesterday_eastern(self, db_session, enable_factory_create):
        """When no target_date is passed the task defaults to yesterday in Eastern time."""
        t = DailyApplicationSubmissionCountsTask(db_session)
        assert t.target_date == date(2026, 11, 29)

    def test_nr_emit_failure_fails_job(self, db_session, enable_factory_create):
        with patch(PATCH_NR, side_effect=Exception("NR down")):
            with pytest.raises(Exception, match="NR down"):
                task(db_session).run()
