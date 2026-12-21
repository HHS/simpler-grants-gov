import logging

from pydantic import Field

import src.adapters.db as db
import src.adapters.db.flask_db as flask_db
from src.constants.lookup_constants import JobType
from src.task.ecs_background_task import ecs_background_task
from src.task.task import Task
from src.task.task_blueprint import task_blueprint
from src.util.env_config import PydanticBaseEnvConfig

logger = logging.getLogger(__name__)


class OpportunitySyncCheckConfig(PydanticBaseEnvConfig):
    # Grants.gov search API to compare our opportunities against
    legacy_search_api_url: str = Field(alias="LEGACY_SEARCH_API_URL")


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
