from datetime import datetime, timezone

import pytest
from pydantic import ValidationError
from sqlalchemy import delete, select, text

import src.task.opportunities.opportunity_sync_check_task as sync_check
from src.constants.lookup_constants import JobStatus
from src.db.models.opportunity_models import Opportunity
from src.db.models.task_models import JobLog
from src.task.opportunities.opportunity_sync_check_task import (
    LOAD_JOB_TYPE,
    TRANSFORM_JOB_TYPE,
    OpportunitySyncCheckConfig,
    OpportunitySyncCheckTask,
)
from tests.conftest import BaseTestClass
from tests.lib.db_testing import cascade_delete_from_db_table
from tests.src.db.models.factories import (
    AgencyFactory,
    ForeignTopportunityFactory,
    JobLogFactory,
    OpportunityFactory,
    StagingTopportunityFactory,
)

LEGACY_SEARCH_API_URL = "https://legacy.test/v1/api/search2"

Metrics = OpportunitySyncCheckTask.Metrics

# 15:00 UTC is 10:00 US Eastern, the legacy wall-clock time the sync cutoff is compared in
LOAD_STARTED_AT = datetime(2026, 12, 29, 15, 0, tzinfo=timezone.utc)
TRANSFORM_STARTED_AT = datetime(2026, 12, 29, 15, 5, tzinfo=timezone.utc)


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


def logs_with_message(caplog, message: str) -> list[dict]:
    return [record.__dict__ for record in caplog.records if record.message == message]


class TestOpportunityDatabaseSyncCheck(BaseTestClass):
    @pytest.fixture(autouse=True)
    def clear_tables(
        self, db_session, test_foreign_schema, test_staging_schema, enable_factory_create
    ):
        db_session.execute(text(f"TRUNCATE TABLE {test_foreign_schema}.topportunity"))
        db_session.execute(text(f"TRUNCATE TABLE {test_staging_schema}.topportunity CASCADE"))
        cascade_delete_from_db_table(db_session, Opportunity)
        db_session.execute(
            delete(JobLog).where(JobLog.job_type.in_([LOAD_JOB_TYPE, TRANSFORM_JOB_TYPE]))
        )
        db_session.commit()

    def run_task(self, db_session) -> OpportunitySyncCheckTask:
        task = OpportunitySyncCheckTask(db_session)
        task.run()
        return task

    def create_completed_load_transform(self) -> None:
        JobLogFactory.create(job_type=LOAD_JOB_TYPE, created_at=LOAD_STARTED_AT)
        JobLogFactory.create(job_type=TRANSFORM_JOB_TYPE, created_at=TRANSFORM_STARTED_AT)

    def test_counts_and_differences(self, db_session):
        for legacy_id in [1001, 1002, 1003]:
            ForeignTopportunityFactory.create(opportunity_id=legacy_id)
        OpportunityFactory.create(legacy_opportunity_id=1001)
        OpportunityFactory.create(legacy_opportunity_id=1002)
        OpportunityFactory.create(legacy_opportunity_id=9001)
        OpportunityFactory.create(legacy_opportunity_id=None)
        OpportunityFactory.create(legacy_opportunity_id=None, is_simpler_grants_opportunity=True)

        metrics = self.run_task(db_session).metrics

        assert metrics[Metrics.LEGACY_OPPORTUNITY_COUNT] == 3
        assert metrics[Metrics.SIMPLER_OPPORTUNITY_COUNT] == 5
        assert metrics[Metrics.LEGACY_ONLY_OPPORTUNITY_COUNT] == 1
        assert metrics[Metrics.SIMPLER_ONLY_OPPORTUNITY_COUNT] == 2
        assert metrics[Metrics.OPPORTUNITY_DIFFERENCE_COUNT] == 3

    def test_legacy_only_sync_lag_uses_last_load_in_eastern_time(self, db_session):
        """11:00 Eastern is after the 10:00 Eastern cutoff even though it is before 15:00 UTC"""
        self.create_completed_load_transform()
        ForeignTopportunityFactory.create(
            opportunity_id=2001, last_upd_date=datetime(2026, 12, 29, 11, 0)
        )
        ForeignTopportunityFactory.create(
            opportunity_id=2002, last_upd_date=None, created_date=datetime(2026, 12, 29, 9, 0)
        )

        metrics = self.run_task(db_session).metrics

        assert metrics[Metrics.LEGACY_ONLY_OPPORTUNITY_COUNT] == 2
        assert metrics[Metrics.LEGACY_ONLY_LIKELY_SYNC_LAG_COUNT] == 1

    def test_sync_cutoff_ignores_failed_and_unfinished_runs(self, db_session, caplog):
        self.create_completed_load_transform()
        later = datetime(2026, 12, 29, 16, 0, tzinfo=timezone.utc)
        JobLogFactory.create(job_type=LOAD_JOB_TYPE, created_at=later)
        JobLogFactory.create(
            job_type=TRANSFORM_JOB_TYPE, created_at=later, job_status=JobStatus.FAILED
        )
        ForeignTopportunityFactory.create(
            opportunity_id=2101, last_upd_date=datetime(2026, 12, 29, 10, 30)
        )

        metrics = self.run_task(db_session).metrics

        assert metrics[Metrics.LEGACY_ONLY_LIKELY_SYNC_LAG_COUNT] == 1
        [result] = logs_with_message(caplog, "Opportunity database sync check results")
        assert result["sync_cutoff"] == "2026-12-29T10:00:00"

    def test_no_load_transform_run_marks_nothing_as_sync_lag(self, db_session, caplog):
        ForeignTopportunityFactory.create(opportunity_id=2201, last_upd_date=datetime.now())

        metrics = self.run_task(db_session).metrics

        assert metrics[Metrics.LEGACY_ONLY_LIKELY_SYNC_LAG_COUNT] == 0
        assert logs_with_message(
            caplog, "No completed load-transform run found to compare legacy changes to"
        )

    def test_simpler_only_sync_lag_when_loaded_from_legacy(self, db_session):
        """An opportunity still in staging was deleted in legacy and the delete isn't applied yet"""
        StagingTopportunityFactory.create(opportunity_id=3001, cfdas=[])
        OpportunityFactory.create(legacy_opportunity_id=3001)
        OpportunityFactory.create(legacy_opportunity_id=3002)

        metrics = self.run_task(db_session).metrics

        assert metrics[Metrics.SIMPLER_ONLY_OPPORTUNITY_COUNT] == 2
        assert metrics[Metrics.SIMPLER_ONLY_LIKELY_SYNC_LAG_COUNT] == 1

    def test_test_agency_counts(self, db_session):
        test_agency = AgencyFactory.create(is_test_agency=True)
        real_agency = AgencyFactory.create(is_test_agency=False)
        ForeignTopportunityFactory.create(owningagency=test_agency.agency_code)
        ForeignTopportunityFactory.create(owningagency=test_agency.agency_code)
        ForeignTopportunityFactory.create(owningagency=real_agency.agency_code)
        OpportunityFactory.create(agency_code=test_agency.agency_code)
        OpportunityFactory.create(agency_code=real_agency.agency_code)

        metrics = self.run_task(db_session).metrics

        assert metrics[Metrics.LEGACY_TEST_AGENCY_OPPORTUNITY_COUNT] == 2
        assert metrics[Metrics.SIMPLER_TEST_AGENCY_OPPORTUNITY_COUNT] == 1

    def test_logs_each_difference(self, db_session, caplog):
        self.create_completed_load_transform()
        ForeignTopportunityFactory.create(
            opportunity_id=4001, last_upd_date=datetime(2026, 12, 29, 9, 0)
        )
        simpler_only = OpportunityFactory.create(legacy_opportunity_id=4002)

        self.run_task(db_session)

        [legacy_log] = logs_with_message(caplog, "Opportunity exists in legacy but not in simpler")
        assert legacy_log["legacy_opportunity_id"] == 4001
        assert legacy_log["legacy_last_changed"] == "2026-12-29T09:00:00"
        assert legacy_log["is_likely_sync_lag"] is False

        [simpler_log] = logs_with_message(caplog, "Opportunity exists in simpler but not in legacy")
        assert simpler_log["opportunity_id"] == str(simpler_only.opportunity_id)
        assert simpler_log["legacy_opportunity_id"] == 4002
        assert simpler_log["is_likely_sync_lag"] is False

        [result] = logs_with_message(caplog, "Opportunity database sync check results")
        assert result[Metrics.OPPORTUNITY_DIFFERENCE_COUNT] == 2

    def test_caps_logged_differences_and_logs_unexplained_first(
        self, db_session, caplog, monkeypatch
    ):
        monkeypatch.setattr(sync_check, "MAX_LOGGED_OPPORTUNITIES", 1)
        self.create_completed_load_transform()
        ForeignTopportunityFactory.create(
            opportunity_id=5001, last_upd_date=datetime(2026, 12, 29, 11, 0)
        )
        ForeignTopportunityFactory.create(
            opportunity_id=5002, last_upd_date=datetime(2026, 12, 29, 9, 0)
        )

        self.run_task(db_session)

        [legacy_log] = logs_with_message(caplog, "Opportunity exists in legacy but not in simpler")
        assert legacy_log["legacy_opportunity_id"] == 5002
        [omitted] = logs_with_message(
            caplog, "Too many opportunity differences to log individually"
        )
        assert omitted["difference_type"] == "legacy_only"
        assert omitted["total_count"] == 2
