from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import delete, select

import src.task.notifications.saved_opportunity_notification as saved_opportunity_notification
import tests.src.db.models.factories as factories
from src.constants.email_constants import EmailType
from src.constants.lookup_constants import (
    ExternalUserType,
    JobStatus,
    NotificationQueueStatus,
    NotificationType,
    OpportunityStatus,
)
from src.db.models.opportunity_models import Opportunity
from src.db.models.task_models import JobLog
from src.db.models.user_models import (
    NotificationJobContent,
    NotificationQueue,
    SuppressedEmail,
    UserSavedOpportunity,
)
from src.task.notifications.config import EmailNotificationConfig, _reset_email_config
from src.task.notifications.opportunity_notifcation import OpportunityNotificationTask
from src.task.notifications.process_notification_queue import (
    NotificationQueueProcessor,
    NotificationQueueProcessorConfig,
)
from src.task.notifications.saved_opportunity_notification import SavedOpportunityNotificationTask
from tests.lib.db_testing import cascade_delete_from_db_table

TASK_NAME = SavedOpportunityNotificationTask.__name__
BASE_TIME = datetime(2025, 1, 1, 12, 0, 0, tzinfo=timezone.utc)
LAST_NOTIFIED_AT = BASE_TIME + timedelta(minutes=1)


@pytest.fixture(autouse=True)
def clear_data(db_session):
    _reset_email_config()
    db_session.execute(delete(NotificationQueue))
    db_session.execute(delete(NotificationJobContent))
    db_session.execute(delete(JobLog).where(JobLog.job_type == TASK_NAME))
    db_session.execute(delete(SuppressedEmail))
    db_session.commit()
    cascade_delete_from_db_table(db_session, UserSavedOpportunity)
    cascade_delete_from_db_table(db_session, Opportunity)


@pytest.fixture
def notification_config():
    config = EmailNotificationConfig()
    config.frontend_base_url = "http://frontend.test"
    config.reset_emails_without_sending = False
    config.sync_suppressed_emails = False
    return config


def _create_user(email: str | None = None):
    user = factories.UserFactory.create()
    if email is not None:
        factories.LinkExternalUserFactory.create(
            user=user, email=email, external_user_type=ExternalUserType.LOGIN_GOV
        )
    return user


def _create_changed_opportunity(title: str) -> Opportunity:
    """An opportunity that was closed after its first version"""
    opportunity = factories.OpportunityFactory.create(
        opportunity_title=title, is_posted_summary=True
    )
    factories.OpportunityVersionFactory.create(opportunity=opportunity, created_at=BASE_TIME)
    opportunity.current_opportunity_summary.opportunity_status = OpportunityStatus.CLOSED
    factories.OpportunityVersionFactory.create(
        opportunity=opportunity, created_at=BASE_TIME + timedelta(hours=1)
    )
    return opportunity


def _save_opportunity(user, opportunity, last_notified_at=LAST_NOTIFIED_AT):
    return factories.UserSavedOpportunityFactory.create(
        user=user, opportunity=opportunity, last_notified_at=last_notified_at
    )


def _run_task(db_session, notification_config) -> SavedOpportunityNotificationTask:
    task = SavedOpportunityNotificationTask(db_session, notification_config)
    task.run()
    return task


def _get_job_contents(db_session) -> list[NotificationJobContent]:
    return list(db_session.execute(select(NotificationJobContent)).scalars().all())


def _get_queue_rows(db_session) -> list[NotificationQueue]:
    return list(db_session.execute(select(NotificationQueue)).scalars().all())


def test_queues_one_email_for_user_with_several_saved_opportunities(
    db_session, enable_factory_create, notification_config
):
    """Each user gets one content row and one pending queue row covering all their changes"""
    user = _create_user(email="saved-opportunity@example.com")
    first = _create_changed_opportunity("First Saved Opportunity")
    second = _create_changed_opportunity("Second Saved Opportunity")
    saved_opportunities = [_save_opportunity(user, first), _save_opportunity(user, second)]

    task = _run_task(db_session, notification_config)

    job_contents = _get_job_contents(db_session)
    assert len(job_contents) == 1
    job_content = job_contents[0]
    assert job_content.job_id == task.job.job_id
    assert job_content.notification_type == NotificationType.OPPORTUNITY_UPDATES
    assert job_content.subject == "Your saved funding opportunities changed on Simpler.Grants.gov"
    assert "First Saved Opportunity" in job_content.email_body
    assert "Second Saved Opportunity" in job_content.email_body

    queue_rows = _get_queue_rows(db_session)
    assert len(queue_rows) == 1
    assert queue_rows[0].user_id == user.user_id
    assert queue_rows[0].job_content_id == job_content.notification_job_content_id
    assert queue_rows[0].status == NotificationQueueStatus.PENDING

    for saved_opportunity in saved_opportunities:
        db_session.refresh(saved_opportunity)
        assert saved_opportunity.last_notified_at > BASE_TIME + timedelta(hours=1)

    db_session.refresh(task.job)
    assert task.job.job_status == JobStatus.COMPLETED
    assert task.metrics[task.Metrics.USERS_QUEUED] == 1
    assert task.metrics[task.Metrics.OPPORTUNITIES_WITH_CHANGES] == 2
    assert task.metrics[task.Metrics.TOTAL_OPPORTUNITIES] == 2


def test_email_matches_legacy_saved_opportunity_email(
    db_session, enable_factory_create, notification_config
):
    """The queued subject and body are the same as OpportunityNotificationTask sends"""
    user = _create_user(email="saved-opportunity@example.com")
    _save_opportunity(user, _create_changed_opportunity("Saved Opportunity"))

    legacy_notifications = OpportunityNotificationTask(
        db_session, notification_config
    ).collect_email_notifications()
    db_session.rollback()

    _run_task(db_session, notification_config)

    job_contents = _get_job_contents(db_session)
    assert len(legacy_notifications) == 1
    assert len(job_contents) == 1
    assert job_contents[0].subject == legacy_notifications[0].subject
    assert job_contents[0].email_body == legacy_notifications[0].content


def test_opportunity_saved_by_several_users(db_session, enable_factory_create, notification_config):
    """Each user gets their own email, and the opportunity counts once in total_opportunities"""
    opportunity = _create_changed_opportunity("Shared Saved Opportunity")
    users = [_create_user(email="first@example.com"), _create_user(email="second@example.com")]
    for user in users:
        _save_opportunity(user, opportunity)

    task = _run_task(db_session, notification_config)

    assert {row.user_id for row in _get_queue_rows(db_session)} == {u.user_id for u in users}
    assert len(_get_job_contents(db_session)) == 2
    assert task.metrics[task.Metrics.USERS_QUEUED] == 2
    assert task.metrics[task.Metrics.OPPORTUNITIES_WITH_CHANGES] == 2
    assert task.metrics[task.Metrics.TOTAL_OPPORTUNITIES] == 1


def test_no_changes_queues_nothing(db_session, enable_factory_create, notification_config):
    user = _create_user(email="saved-opportunity@example.com")
    notified_after_changes = BASE_TIME + timedelta(hours=2)
    saved_opportunity = _save_opportunity(
        user, _create_changed_opportunity("Saved Opportunity"), notified_after_changes
    )

    task = _run_task(db_session, notification_config)

    assert _get_job_contents(db_session) == []
    assert _get_queue_rows(db_session) == []
    db_session.refresh(saved_opportunity)
    assert saved_opportunity.last_notified_at == notified_after_changes
    db_session.refresh(task.job)
    assert task.job.job_status == JobStatus.COMPLETED
    assert task.metrics[task.Metrics.USERS_QUEUED] == 0
    assert task.metrics[task.Metrics.OPPORTUNITIES_WITH_CHANGES] == 0
    assert task.metrics[task.Metrics.TOTAL_OPPORTUNITIES] == 0


@pytest.mark.parametrize("is_suppressed", [False, True])
def test_users_without_email_or_suppressed_are_not_queued(
    db_session, enable_factory_create, notification_config, is_suppressed
):
    if is_suppressed:
        user = _create_user(email="suppressed@example.com")
        factories.SuppressedEmailFactory.create(email="suppressed@example.com")
    else:
        user = _create_user()
    _save_opportunity(user, _create_changed_opportunity("Saved Opportunity"))

    _run_task(db_session, notification_config)

    assert _get_job_contents(db_session) == []
    assert _get_queue_rows(db_session) == []


def test_email_disabled_queues_nothing_and_advances_last_notified_at(
    db_session, enable_factory_create, notification_config
):
    user = _create_user(email="saved-opportunity@example.com")
    factories.UserSavedOpportunityNotificationFactory.create(
        user=user, organization=None, email_enabled=False
    )
    saved_opportunity = _save_opportunity(user, _create_changed_opportunity("Saved Opportunity"))

    _run_task(db_session, notification_config)

    assert _get_job_contents(db_session) == []
    assert _get_queue_rows(db_session) == []
    db_session.refresh(saved_opportunity)
    assert saved_opportunity.last_notified_at > BASE_TIME + timedelta(hours=1)


def test_failure_rolls_back_all_writes(
    db_session, enable_factory_create, notification_config, monkeypatch
):
    """An error on the last_notified_at update leaves no queued emails behind"""

    def fail_update(*args, **kwargs):
        raise RuntimeError("update failed")

    monkeypatch.setattr(saved_opportunity_notification, "update", fail_update)
    user = _create_user(email="saved-opportunity@example.com")
    saved_opportunity = _save_opportunity(user, _create_changed_opportunity("Saved Opportunity"))

    task = SavedOpportunityNotificationTask(db_session, notification_config)
    with pytest.raises(RuntimeError, match="update failed"):
        task.run()

    assert _get_job_contents(db_session) == []
    assert _get_queue_rows(db_session) == []
    db_session.refresh(saved_opportunity)
    assert saved_opportunity.last_notified_at == LAST_NOTIFIED_AT
    db_session.refresh(task.job)
    assert task.job.job_status == JobStatus.FAILED


def test_queued_email_is_sent_by_processor(
    cli_runner,
    db_client,
    db_session,
    enable_factory_create,
    notification_config,
    ses_client,
    get_sent_emails,
    sent_email_tags,
):
    """The CLI queues the email, then the queue processor sends it tagged opportunity_updates"""
    user = _create_user(email="saved-opportunity@example.com")
    _save_opportunity(user, _create_changed_opportunity("Saved Opportunity"))

    result = cli_runner.invoke(args=["task", "saved-opportunity-notification"])
    assert result.exit_code == 0, result.output

    with db_client.get_session() as processor_session:
        NotificationQueueProcessor(
            processor_session,
            config=NotificationQueueProcessorConfig(
                notification_processor_poll_interval_sec=0,
                notification_processor_maximum_batch_count=1,
            ),
            notification_config=notification_config,
        ).run()

    emails = get_sent_emails()
    assert len(emails) == 1
    assert emails[0].destinations["ToAddresses"] == ["saved-opportunity@example.com"]
    assert sent_email_tags[0].email_tags == {"email_type": EmailType.OPPORTUNITY_UPDATES}

    db_session.expire_all()
    queue_rows = _get_queue_rows(db_session)
    assert len(queue_rows) == 1
    assert queue_rows[0].status == NotificationQueueStatus.SENT
