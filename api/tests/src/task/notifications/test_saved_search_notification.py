from datetime import timedelta
from unittest import mock

import pytest
from sqlalchemy import delete, select

import src.task.notifications.email_notification as email_notification
import src.task.notifications.saved_search_notification as saved_search_notification
import src.task.notifications.search_notification as search_notification
import tests.src.db.models.factories as factories
from src.constants.email_constants import EmailType
from src.constants.lookup_constants import (
    ExternalUserType,
    JobStatus,
    NotificationQueueStatus,
    NotificationType,
)
from src.db.models.task_models import JobLog
from src.db.models.user_models import (
    NotificationJobContent,
    NotificationQueue,
    SuppressedEmail,
    UserSavedSearch,
)
from src.task.notifications.config import EmailNotificationConfig, _reset_email_config
from src.task.notifications.email_notification import EmailNotificationTask
from src.task.notifications.process_notification_queue import (
    NotificationQueueProcessor,
    NotificationQueueProcessorConfig,
)
from src.task.notifications.saved_search_notification import SavedSearchNotificationTask
from src.task.notifications.search_notification import SearchNotificationTask
from src.util import datetime_util
from tests.lib.db_testing import cascade_delete_from_db_table

TASK_NAME = SavedSearchNotificationTask.__name__
LAST_NOTIFIED_AT = datetime_util.utcnow() - timedelta(days=1)


class FakeSearch:
    """Stands in for search_opportunities_id, returning fixed results per keyword"""

    def __init__(self):
        self.results: dict[str, list] = {}
        self.calls: list[dict] = []

    def __call__(self, search_client, search_query: dict) -> list:
        self.calls.append(search_query)
        return self.results.get(search_query["keywords"], [])


@pytest.fixture(autouse=True)
def clear_data(db_session):
    _reset_email_config()
    db_session.execute(delete(NotificationQueue))
    db_session.execute(delete(NotificationJobContent))
    db_session.execute(delete(JobLog).where(JobLog.job_type == TASK_NAME))
    db_session.execute(delete(SuppressedEmail))
    db_session.commit()
    cascade_delete_from_db_table(db_session, UserSavedSearch)


@pytest.fixture
def notification_config():
    config = EmailNotificationConfig()
    config.frontend_base_url = "http://frontend.test"
    config.reset_emails_without_sending = False
    config.sync_suppressed_emails = False
    config.enable_saved_search_notification_queue = True
    return config


@pytest.fixture
def fake_search(monkeypatch):
    fake = FakeSearch()
    monkeypatch.setattr(search_notification, "search_opportunities_id", fake)
    return fake


@pytest.fixture
def opportunities(enable_factory_create):
    return [
        factories.OpportunityFactory.create(opportunity_title=f"Saved Search Opportunity {i}")
        for i in range(3)
    ]


def _create_user(email: str | None = None):
    user = factories.UserFactory.create()
    if email is not None:
        factories.LinkExternalUserFactory.create(
            user=user, email=email, external_user_type=ExternalUserType.LOGIN_GOV
        )
    return user


def _create_saved_search(user, keywords: str, searched_opportunity_ids: list, **query_kwargs):
    return factories.UserSavedSearchFactory.create(
        user=user,
        search_query={"keywords": keywords, **query_kwargs},
        searched_opportunity_ids=searched_opportunity_ids,
        last_notified_at=LAST_NOTIFIED_AT,
    )


def _run_task(db_session, search_client, notification_config) -> SavedSearchNotificationTask:
    task = SavedSearchNotificationTask(db_session, search_client, notification_config)
    task.run()
    return task


def _get_job_contents(db_session) -> list[NotificationJobContent]:
    return list(db_session.execute(select(NotificationJobContent)).scalars().all())


def _get_queue_rows(db_session) -> list[NotificationQueue]:
    return list(db_session.execute(select(NotificationQueue)).scalars().all())


def _ids(opportunities) -> list:
    return [opportunity.opportunity_id for opportunity in opportunities]


def test_queues_one_email_for_user_with_several_saved_searches(
    db_session,
    search_client,
    enable_factory_create,
    notification_config,
    fake_search,
    opportunities,
):
    """Each user gets one content row and one pending queue row covering all their saved searches"""
    user = _create_user(email="saved-search@example.com")
    fake_search.results = {
        "first": _ids(opportunities[:2]),
        "second": _ids(opportunities[1:]),
    }
    first_search = _create_saved_search(user, "first", [opportunities[0].opportunity_id])
    second_search = _create_saved_search(user, "second", [])

    task = _run_task(db_session, search_client, notification_config)

    job_contents = _get_job_contents(db_session)
    assert len(job_contents) == 1
    job_content = job_contents[0]
    assert job_content.job_id == task.job.job_id
    assert job_content.notification_type == NotificationType.SEARCH_UPDATES
    assert job_content.subject.startswith("2 New Grants Published on ")
    assert opportunities[0].opportunity_title not in job_content.email_body
    assert opportunities[1].opportunity_title in job_content.email_body
    assert opportunities[2].opportunity_title in job_content.email_body

    queue_rows = _get_queue_rows(db_session)
    assert len(queue_rows) == 1
    assert queue_rows[0].user_id == user.user_id
    assert queue_rows[0].job_content_id == job_content.notification_job_content_id
    assert queue_rows[0].status == NotificationQueueStatus.PENDING

    for saved_search, expected_ids in [
        (first_search, fake_search.results["first"]),
        (second_search, fake_search.results["second"]),
    ]:
        db_session.refresh(saved_search)
        assert saved_search.searched_opportunity_ids == expected_ids
        assert saved_search.last_notified_at > LAST_NOTIFIED_AT

    db_session.refresh(task.job)
    assert task.job.job_status == JobStatus.COMPLETED
    assert task.metrics[task.Metrics.USERS_QUEUED] == 1
    assert task.metrics[task.Metrics.SEARCHES_WITH_NEW_MATCHES] == 2
    assert task.metrics[task.Metrics.TOTAL_OPPORTUNITIES] == 2


def test_email_matches_legacy_saved_search_email(
    db_session,
    search_client,
    enable_factory_create,
    notification_config,
    fake_search,
    opportunities,
):
    """The queued subject and body are the same as SearchNotificationTask sends"""
    user = _create_user(email="saved-search@example.com")
    fake_search.results = {"query": _ids(opportunities)}
    _create_saved_search(user, "query", [])

    legacy_notifications = SearchNotificationTask(
        db_session, search_client, notification_config
    ).collect_email_notifications()
    db_session.rollback()

    _run_task(db_session, search_client, notification_config)

    job_contents = _get_job_contents(db_session)
    assert len(legacy_notifications) == 1
    assert len(job_contents) == 1
    assert job_contents[0].subject == legacy_notifications[0].subject
    assert job_contents[0].email_body == legacy_notifications[0].content


def test_users_with_same_query_share_one_search_request(
    db_session,
    search_client,
    enable_factory_create,
    notification_config,
    fake_search,
    opportunities,
):
    """Saved searches with the same query, ignoring pagination, are searched once"""
    first_user = _create_user(email="first@example.com")
    second_user = _create_user(email="second@example.com")
    fake_search.results = {"shared": _ids(opportunities)}
    _create_saved_search(first_user, "shared", [])
    _create_saved_search(second_user, "shared", [], pagination={"page_offset": 2, "page_size": 10})

    task = _run_task(db_session, search_client, notification_config)

    assert len(fake_search.calls) == 1
    assert {row.user_id for row in _get_queue_rows(db_session)} == {
        first_user.user_id,
        second_user.user_id,
    }
    assert len(_get_job_contents(db_session)) == 2
    assert task.metrics[task.Metrics.USERS_QUEUED] == 2
    assert task.metrics[task.Metrics.TOTAL_OPPORTUNITIES] == 6


def test_no_new_matches_queues_nothing(
    db_session,
    search_client,
    enable_factory_create,
    notification_config,
    fake_search,
    opportunities,
):
    user = _create_user(email="saved-search@example.com")
    fake_search.results = {"query": _ids(opportunities)}
    saved_search = _create_saved_search(user, "query", _ids(opportunities))

    task = _run_task(db_session, search_client, notification_config)

    assert _get_job_contents(db_session) == []
    assert _get_queue_rows(db_session) == []
    db_session.refresh(saved_search)
    assert saved_search.last_notified_at == LAST_NOTIFIED_AT
    db_session.refresh(task.job)
    assert task.job.job_status == JobStatus.COMPLETED
    assert task.metrics[task.Metrics.USERS_QUEUED] == 0
    assert task.metrics[task.Metrics.SEARCHES_WITH_NEW_MATCHES] == 0
    assert task.metrics[task.Metrics.TOTAL_OPPORTUNITIES] == 0


@pytest.mark.parametrize("is_suppressed", [False, True])
def test_users_without_email_or_suppressed_are_not_queued(
    db_session,
    search_client,
    enable_factory_create,
    notification_config,
    fake_search,
    opportunities,
    is_suppressed,
):
    if is_suppressed:
        user = _create_user(email="suppressed@example.com")
        factories.SuppressedEmailFactory.create(email="suppressed@example.com")
    else:
        user = _create_user()
    fake_search.results = {"query": _ids(opportunities)}
    _create_saved_search(user, "query", [])

    _run_task(db_session, search_client, notification_config)

    assert _get_job_contents(db_session) == []
    assert _get_queue_rows(db_session) == []


def test_failure_rolls_back_all_writes(
    db_session,
    search_client,
    enable_factory_create,
    notification_config,
    fake_search,
    opportunities,
    monkeypatch,
):
    """An error on the last write leaves no queued emails and the saved search untouched"""

    def fail_update(*args, **kwargs):
        raise RuntimeError("update failed")

    monkeypatch.setattr(saved_search_notification, "update", fail_update)
    user = _create_user(email="saved-search@example.com")
    fake_search.results = {"query": _ids(opportunities)}
    saved_search = _create_saved_search(user, "query", [])

    task = SavedSearchNotificationTask(db_session, search_client, notification_config)
    with pytest.raises(RuntimeError, match="update failed"):
        task.run()

    assert _get_job_contents(db_session) == []
    assert _get_queue_rows(db_session) == []
    db_session.refresh(saved_search)
    assert saved_search.searched_opportunity_ids == []
    assert saved_search.last_notified_at == LAST_NOTIFIED_AT
    db_session.refresh(task.job)
    assert task.job.job_status == JobStatus.FAILED


def test_queued_email_is_sent_by_processor(
    cli_runner,
    db_client,
    db_session,
    enable_factory_create,
    notification_config,
    fake_search,
    opportunities,
    ses_client,
    get_sent_emails,
    sent_email_tags,
    monkeypatch,
):
    """The CLI queues the email, then the queue processor sends it tagged search_updates"""
    monkeypatch.setenv("ENABLE_SAVED_SEARCH_NOTIFICATION_QUEUE", "true")
    user = _create_user(email="saved-search@example.com")
    fake_search.results = {"query": _ids(opportunities)}
    _create_saved_search(user, "query", [])

    result = cli_runner.invoke(args=["task", "saved-search-notification"])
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
    assert emails[0].destinations["ToAddresses"] == ["saved-search@example.com"]
    assert sent_email_tags[0].email_tags == {"email_type": EmailType.SEARCH_UPDATES}

    db_session.expire_all()
    queue_rows = _get_queue_rows(db_session)
    assert len(queue_rows) == 1
    assert queue_rows[0].status == NotificationQueueStatus.SENT


def test_queue_flag_off_exits_without_queuing(
    cli_runner, db_session, enable_factory_create, fake_search, opportunities, monkeypatch
):
    """With the queue flag off the CLI queues nothing and leaves saved searches untouched"""
    monkeypatch.setenv("ENABLE_SAVED_SEARCH_NOTIFICATION_QUEUE", "false")
    user = _create_user(email="saved-search@example.com")
    fake_search.results = {"query": _ids(opportunities)}
    saved_search = _create_saved_search(user, "query", [])

    result = cli_runner.invoke(args=["task", "saved-search-notification"])
    assert result.exit_code == 0, result.output

    assert fake_search.calls == []
    assert _get_job_contents(db_session) == []
    assert _get_queue_rows(db_session) == []
    db_session.refresh(saved_search)
    assert saved_search.searched_opportunity_ids == []
    assert saved_search.last_notified_at == LAST_NOTIFIED_AT


@pytest.mark.parametrize(
    "legacy_enabled,queue_enabled",
    [(True, True), (True, False), (False, True), (False, False)],
)
def test_legacy_and_queue_flags_are_independent(
    db_session,
    search_client,
    enable_factory_create,
    notification_config,
    fake_search,
    opportunities,
    monkeypatch,
    legacy_enabled,
    queue_enabled,
):
    """The legacy flag only controls the in-line send and the queue flag only controls the queue"""
    legacy_task = mock.MagicMock()
    monkeypatch.setattr(email_notification, "SearchNotificationTask", legacy_task)
    notification_config.enable_opportunity_notifications = False
    notification_config.enable_closing_date_notifications = False
    notification_config.enable_org_saved_opportunity_notifications = False
    notification_config.enable_search_notifications = legacy_enabled
    notification_config.enable_saved_search_notification_queue = queue_enabled
    user = _create_user(email="saved-search@example.com")
    fake_search.results = {"query": _ids(opportunities)}
    _create_saved_search(user, "query", [])

    EmailNotificationTask(db_session, search_client, notification_config).run()
    _run_task(db_session, search_client, notification_config)

    assert legacy_task.return_value.run.called is legacy_enabled
    assert len(_get_queue_rows(db_session)) == (1 if queue_enabled else 0)
