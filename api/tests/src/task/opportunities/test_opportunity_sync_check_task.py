import pytest
from pydantic import ValidationError
from sqlalchemy import select

from src.constants.lookup_constants import JobStatus
from src.db.models.task_models import JobLog
from src.task.opportunities.opportunity_sync_check_task import (
    OpportunitySyncCheckConfig,
    OpportunitySyncCheckTask,
)

LEGACY_SEARCH_API_URL = "https://legacy.test/v1/api/search2"


@pytest.fixture(autouse=True)
def legacy_search_api_url(monkeypatch):
    monkeypatch.setenv("LEGACY_SEARCH_API_URL", LEGACY_SEARCH_API_URL)


def test_opportunity_sync_check_cli(cli_runner, db_session, caplog):
    """The task runs from the CLI, logs the legacy search URL, and records a completed job"""
    result = cli_runner.invoke(args=["task", "opportunity-sync-check"])

    assert result.exit_code == 0, result.output

    log_record = next(
        record for record in caplog.records if record.message == "Running opportunity sync check"
    )
    assert log_record.__dict__["legacy_search_api_url"] == LEGACY_SEARCH_API_URL

    job = db_session.execute(
        select(JobLog)
        .where(JobLog.job_type == OpportunitySyncCheckTask.__name__)
        .order_by(JobLog.created_at.desc())
        .limit(1)
    ).scalar_one()
    assert job.job_status == JobStatus.COMPLETED


def test_config_reads_legacy_search_api_url():
    assert OpportunitySyncCheckConfig().legacy_search_api_url == LEGACY_SEARCH_API_URL


def test_config_requires_legacy_search_api_url(monkeypatch):
    monkeypatch.delenv("LEGACY_SEARCH_API_URL")

    with pytest.raises(ValidationError):
        OpportunitySyncCheckConfig()
