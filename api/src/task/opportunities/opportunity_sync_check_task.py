import logging
from dataclasses import dataclass
from datetime import datetime, timezone
from enum import StrEnum

from pydantic import Field
from sqlalchemy import exists, func, select

import src.adapters.db as db
import src.adapters.db.flask_db as flask_db
from src.constants.lookup_constants import JobStatus, JobType
from src.db.models.agency_models import Agency
from src.db.models.foreign.opportunity import Topportunity as LegacyTopportunity
from src.db.models.opportunity_models import Opportunity
from src.db.models.staging.opportunity import Topportunity as StagingTopportunity
from src.db.models.task_models import JobLog
from src.task.ecs_background_task import ecs_background_task
from src.task.task import Task
from src.task.task_blueprint import task_blueprint
from src.util import datetime_util
from src.util.env_config import PydanticBaseEnvConfig

logger = logging.getLogger(__name__)

# Legacy timestamps are US Eastern wall-clock values. Postgres reads them through the foreign
# tables as if they were UTC, the same assumption the load makes (see LoadOracleDataTask).
LEGACY_TIMEZONE = "America/New_York"

# job_log.job_type of the load-transform subtasks (their class names). Importing the classes
# here would be a circular import.
LOAD_JOB_TYPE = "LoadOracleDataTask"
TRANSFORM_JOB_TYPE = "TransformOracleDataTask"

# Cap the per-opportunity log lines for each direction so a large gap can't flood the logs.
# The counts are always logged in full.
MAX_LOGGED_OPPORTUNITIES = 100


class OpportunitySyncCheckConfig(PydanticBaseEnvConfig):
    # Grants.gov search API to compare our opportunities against
    legacy_search_api_url: str = Field(alias="LEGACY_SEARCH_API_URL")


def to_legacy_wall_clock(value: datetime | None) -> datetime | None:
    """Get the naive US Eastern wall-clock time of a legacy timestamp read through a foreign table"""
    if value is None or value.tzinfo is None:
        return value
    return value.astimezone(timezone.utc).replace(tzinfo=None)


@dataclass
class LegacyOnlyOpportunity:
    legacy_opportunity_id: int
    legacy_last_changed: datetime | None
    is_likely_sync_lag: bool


@dataclass
class SimplerOnlyOpportunity:
    opportunity_id: str
    legacy_opportunity_id: int | None
    is_likely_sync_lag: bool


@task_blueprint.cli.command(
    "opportunity-sync-check",
    help="Check that opportunities are in sync between simpler.grants.gov and grants.gov",
)
@ecs_background_task(JobType.OPPORTUNITY_SYNC_CHECK)
@flask_db.with_db_session()
def run_opportunity_sync_check_task(db_session: db.Session) -> None:
    """Run the hourly opportunity sync check task"""
    task = OpportunitySyncCheckTask(db_session)
    task.run()


class OpportunitySyncCheckTask(Task):
    """Log metrics on how in sync opportunities are between simpler.grants.gov and grants.gov"""

    class Metrics(StrEnum):
        LEGACY_OPPORTUNITY_COUNT = "db.legacy_opportunity_count"
        SIMPLER_OPPORTUNITY_COUNT = "db.simpler_opportunity_count"
        OPPORTUNITY_DIFFERENCE_COUNT = "db.opportunity_difference_count"
        LEGACY_ONLY_OPPORTUNITY_COUNT = "db.legacy_only_opportunity_count"
        LEGACY_ONLY_LIKELY_SYNC_LAG_COUNT = "db.legacy_only_likely_sync_lag_count"
        SIMPLER_ONLY_OPPORTUNITY_COUNT = "db.simpler_only_opportunity_count"
        SIMPLER_ONLY_LIKELY_SYNC_LAG_COUNT = "db.simpler_only_likely_sync_lag_count"
        LEGACY_TEST_AGENCY_OPPORTUNITY_COUNT = "db.legacy_test_agency_opportunity_count"
        SIMPLER_TEST_AGENCY_OPPORTUNITY_COUNT = "db.simpler_test_agency_opportunity_count"

    def __init__(
        self,
        db_session: db.Session,
        config: OpportunitySyncCheckConfig | None = None,
    ) -> None:
        super().__init__(db_session)

        if config is None:
            config = OpportunitySyncCheckConfig()
        self.config = config

    def run_task(self) -> None:
        logger.info(
            "Running opportunity sync check",
            extra={"legacy_search_api_url": self.config.legacy_search_api_url},
        )

        with self.db_session.begin():
            self.check_database_opportunities()

    def check_database_opportunities(self) -> None:
        """Compare opportunities in legacy.topportunity against api.opportunity"""
        sync_cutoff = self.get_last_sync_cutoff()

        legacy_count = self.db_session.execute(
            select(func.count()).select_from(LegacyTopportunity)
        ).scalar_one()
        simpler_count = self.db_session.execute(
            select(func.count()).select_from(Opportunity)
        ).scalar_one()

        legacy_only = self.get_legacy_only_opportunities(sync_cutoff)
        simpler_only = self.get_simpler_only_opportunities()

        self.set_metrics(
            {
                self.Metrics.LEGACY_OPPORTUNITY_COUNT: legacy_count,
                self.Metrics.SIMPLER_OPPORTUNITY_COUNT: simpler_count,
                self.Metrics.OPPORTUNITY_DIFFERENCE_COUNT: len(legacy_only) + len(simpler_only),
                self.Metrics.LEGACY_ONLY_OPPORTUNITY_COUNT: len(legacy_only),
                self.Metrics.LEGACY_ONLY_LIKELY_SYNC_LAG_COUNT: sum(
                    o.is_likely_sync_lag for o in legacy_only
                ),
                self.Metrics.SIMPLER_ONLY_OPPORTUNITY_COUNT: len(simpler_only),
                self.Metrics.SIMPLER_ONLY_LIKELY_SYNC_LAG_COUNT: sum(
                    o.is_likely_sync_lag for o in simpler_only
                ),
                self.Metrics.LEGACY_TEST_AGENCY_OPPORTUNITY_COUNT: self.get_legacy_test_agency_count(),
                self.Metrics.SIMPLER_TEST_AGENCY_OPPORTUNITY_COUNT: self.get_simpler_test_agency_count(),
            }
        )

        self.log_legacy_only_opportunities(legacy_only)
        self.log_simpler_only_opportunities(simpler_only)

        logger.info(
            "Opportunity database sync check results",
            extra={"sync_cutoff": sync_cutoff.isoformat() if sync_cutoff else None}
            | {metric: self.metrics[metric] for metric in self.Metrics},
        )

    def get_last_sync_cutoff(self) -> datetime | None:
        """Get the point in legacy time that simpler is synced up to.

        The load copies legacy rows created or updated before the moment its run starts, and
        the transform that follows applies them to api.opportunity. So the cutoff is the start of
        the load that ran before the latest completed transform, in legacy (US Eastern) time.
        Legacy changes after it are expected to be missing until the next load-transform run.
        """
        last_transform = self.db_session.execute(
            select(JobLog.created_at)
            .where(
                JobLog.job_type == TRANSFORM_JOB_TYPE,
                JobLog.job_status == JobStatus.COMPLETED,
            )
            .order_by(JobLog.created_at.desc())
            .limit(1)
        ).scalar_one_or_none()

        if last_transform is None:
            logger.warning("No completed load-transform run found to compare legacy changes to")
            return None

        last_load = self.db_session.execute(
            select(JobLog.created_at)
            .where(
                JobLog.job_type == LOAD_JOB_TYPE,
                JobLog.job_status == JobStatus.COMPLETED,
                JobLog.created_at <= last_transform,
            )
            .order_by(JobLog.created_at.desc())
            .limit(1)
        ).scalar_one_or_none()

        if last_load is None:
            logger.warning("No completed load-transform run found to compare legacy changes to")
            return None

        return datetime_util.adjust_timezone(last_load, LEGACY_TIMEZONE).replace(tzinfo=None)

    def get_legacy_only_opportunities(
        self, sync_cutoff: datetime | None
    ) -> list[LegacyOnlyOpportunity]:
        """Get opportunities in legacy.topportunity that aren't in api.opportunity.

        One is likely sync lag if it was created or last updated in legacy after the sync cutoff.
        """
        last_changed_column = func.coalesce(
            LegacyTopportunity.last_upd_date, LegacyTopportunity.created_date
        )
        rows = self.db_session.execute(
            select(LegacyTopportunity.opportunity_id, last_changed_column)
            .where(
                ~exists().where(
                    Opportunity.legacy_opportunity_id == LegacyTopportunity.opportunity_id
                )
            )
            .order_by(LegacyTopportunity.opportunity_id)
        ).all()

        legacy_only = []
        for legacy_opportunity_id, changed_at in rows:
            last_changed = to_legacy_wall_clock(changed_at)
            legacy_only.append(
                LegacyOnlyOpportunity(
                    legacy_opportunity_id=legacy_opportunity_id,
                    legacy_last_changed=last_changed,
                    is_likely_sync_lag=(
                        sync_cutoff is not None
                        and last_changed is not None
                        and last_changed > sync_cutoff
                    ),
                )
            )
        return legacy_only

    def get_simpler_only_opportunities(self) -> list[SimplerOnlyOpportunity]:
        """Get opportunities in api.opportunity that aren't in legacy.topportunity.

        Opportunities created in simpler (is_simpler_grants_opportunity) are left out. One is
        likely sync lag if the load copied it from legacy (it is in staging.topportunity),
        meaning it was deleted in legacy and the delete hasn't been applied yet. The rest never
        came from legacy, such as those made by build-automatic-opportunities in lower envs.
        """
        loaded_from_legacy = exists().where(
            StagingTopportunity.opportunity_id == Opportunity.legacy_opportunity_id
        )
        rows = self.db_session.execute(
            select(
                Opportunity.opportunity_id,
                Opportunity.legacy_opportunity_id,
                loaded_from_legacy,
            )
            .where(
                Opportunity.is_simpler_grants_opportunity.isnot(True),
                ~exists().where(
                    LegacyTopportunity.opportunity_id == Opportunity.legacy_opportunity_id
                ),
            )
            .order_by(Opportunity.legacy_opportunity_id)
        ).all()

        return [
            SimplerOnlyOpportunity(
                opportunity_id=str(opportunity_id),
                legacy_opportunity_id=legacy_opportunity_id,
                is_likely_sync_lag=is_loaded,
            )
            for opportunity_id, legacy_opportunity_id, is_loaded in rows
        ]

    def get_legacy_test_agency_count(self) -> int:
        """Count legacy opportunities whose agency is a test agency.

        Legacy has no test agency flag, so this uses the one the agency transform sets on
        api.agency, keeping both counts on the same definition.
        """
        return self.db_session.execute(
            select(func.count())
            .select_from(LegacyTopportunity)
            .join(Agency, Agency.agency_code == LegacyTopportunity.owningagency)
            .where(Agency.is_test_agency.is_(True))
        ).scalar_one()

    def get_simpler_test_agency_count(self) -> int:
        """Count simpler opportunities whose agency is a test agency"""
        return self.db_session.execute(
            select(func.count())
            .select_from(Opportunity)
            .join(Agency, Agency.agency_code == Opportunity.agency_code)
            .where(Agency.is_test_agency.is_(True))
        ).scalar_one()

    def log_legacy_only_opportunities(self, opportunities: list[LegacyOnlyOpportunity]) -> None:
        # Log the ones that aren't explained by sync lag first, so the cap never hides them
        ordered = sorted(opportunities, key=lambda o: o.is_likely_sync_lag)
        for opportunity in ordered[:MAX_LOGGED_OPPORTUNITIES]:
            logger.info(
                "Opportunity exists in legacy but not in simpler",
                extra={
                    "legacy_opportunity_id": opportunity.legacy_opportunity_id,
                    "legacy_last_changed": (
                        opportunity.legacy_last_changed.isoformat()
                        if opportunity.legacy_last_changed
                        else None
                    ),
                    "is_likely_sync_lag": opportunity.is_likely_sync_lag,
                },
            )
        self._log_omitted(opportunities, "legacy_only")

    def log_simpler_only_opportunities(self, opportunities: list[SimplerOnlyOpportunity]) -> None:
        ordered = sorted(opportunities, key=lambda o: o.is_likely_sync_lag)
        for opportunity in ordered[:MAX_LOGGED_OPPORTUNITIES]:
            logger.info(
                "Opportunity exists in simpler but not in legacy",
                extra={
                    "opportunity_id": opportunity.opportunity_id,
                    "legacy_opportunity_id": opportunity.legacy_opportunity_id,
                    "is_likely_sync_lag": opportunity.is_likely_sync_lag,
                },
            )
        self._log_omitted(opportunities, "simpler_only")

    def _log_omitted(self, opportunities: list, difference_type: str) -> None:
        if len(opportunities) > MAX_LOGGED_OPPORTUNITIES:
            logger.info(
                "Too many opportunity differences to log individually",
                extra={
                    "difference_type": difference_type,
                    "total_count": len(opportunities),
                    "logged_count": MAX_LOGGED_OPPORTUNITIES,
                },
            )
