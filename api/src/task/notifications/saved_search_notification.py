import logging
import uuid
from enum import StrEnum

from sqlalchemy import insert, update

import src.adapters.db as db
import src.adapters.db.flask_db as flask_db
import src.adapters.search as search
import src.adapters.search.flask_opensearch as flask_opensearch
from src.constants.lookup_constants import JobType, NotificationQueueStatus, NotificationType
from src.db.models.user_models import NotificationJobContent, NotificationQueue, UserSavedSearch
from src.task.ecs_background_task import ecs_background_task
from src.task.notifications.config import EmailNotificationConfig, get_email_config
from src.task.notifications.search_notification import collect_saved_search_emails
from src.task.task import Task
from src.task.task_blueprint import task_blueprint
from src.util import datetime_util

logger = logging.getLogger(__name__)


@task_blueprint.cli.command(
    "saved-search-notification",
    help="Queue saved search emails for users whose saved searches have new matches",
)
@ecs_background_task(JobType.SAVED_SEARCH_NOTIFICATION)
@flask_opensearch.with_search_client()
@flask_db.with_db_session()
def run_saved_search_notification_task(
    db_session: db.Session, search_client: search.SearchClient
) -> None:
    """Run the saved search notification enqueue task"""
    task = SavedSearchNotificationTask(db_session, search_client)
    task.run()


class SavedSearchNotificationTask(Task):
    """Queue an email for each user whose saved searches have new matches

    New matches are found the same way as SearchNotificationTask: each saved search's current
    top 25 results are compared with its searched_opportunity_ids. Each user with new matches
    gets one notification_job_content row with their rendered email, and one pending
    notification_queue row. A separate processor sends the emails.

    A saved search's last_notified_at is set when its email is queued, not when it is sent.
    SearchNotificationTask only sets it after a successful send, so in this task it means
    "queued", and it is not reset if the processor later fails or suppresses the email.

    Users on the suppression list are skipped here as well as by the processor before sending,
    which keeps the recipients the same as SearchNotificationTask's.
    """

    class Metrics(StrEnum):
        USERS_QUEUED = "users_queued"
        SEARCHES_WITH_NEW_MATCHES = "searches_with_new_matches"
        TOTAL_OPPORTUNITIES = "total_opportunities"

    def __init__(
        self,
        db_session: db.Session,
        search_client: search.SearchClient,
        notification_config: EmailNotificationConfig | None = None,
    ) -> None:
        super().__init__(db_session)
        self.search_client = search_client

        if notification_config is None:
            notification_config = get_email_config()
        self.notification_config = notification_config

    def run_task(self) -> None:
        if not self.notification_config.enable_saved_search_notification_queue:
            logger.info("Saved search notification queue is disabled, skipping saved search emails")
            return

        # Everything is written in a single transaction so a failure partway through
        # leaves no queued emails behind and no saved search marked as notified.
        try:
            self._enqueue_notifications()
        except Exception:
            self.db_session.rollback()
            raise

        self.db_session.commit()

    def _enqueue_notifications(self) -> None:
        if self.job is None:
            raise ValueError("Job is not initialized")

        saved_search_emails = collect_saved_search_emails(
            self.db_session, self.search_client, self.notification_config.frontend_base_url
        )
        saved_search_ids = [
            saved_search_id
            for saved_search_email in saved_search_emails
            for saved_search_id in saved_search_email.saved_search_ids
        ]

        self.set_metrics(
            {
                self.Metrics.USERS_QUEUED: len(saved_search_emails),
                self.Metrics.SEARCHES_WITH_NEW_MATCHES: len(saved_search_ids),
                self.Metrics.TOTAL_OPPORTUNITIES: sum(
                    saved_search_email.opportunity_count
                    for saved_search_email in saved_search_emails
                ),
            }
        )

        if not saved_search_emails:
            logger.info(
                "No saved searches with new matches, skipping saved search emails",
                extra={"job_id": self.job.job_id},
            )
            return

        job_contents = [
            NotificationJobContent(
                notification_job_content_id=uuid.uuid4(),
                job_id=self.job.job_id,
                notification_type=NotificationType.SEARCH_UPDATES,
                subject=saved_search_email.subject,
                email_body=saved_search_email.content,
            )
            for saved_search_email in saved_search_emails
        ]
        self.db_session.add_all(job_contents)
        self.db_session.flush()

        self.db_session.execute(
            insert(NotificationQueue),
            [
                {
                    "job_content_id": job_content.notification_job_content_id,
                    "user_id": saved_search_email.user_id,
                    "status": NotificationQueueStatus.PENDING,
                }
                for job_content, saved_search_email in zip(
                    job_contents, saved_search_emails, strict=True
                )
            ],
        )

        self.db_session.execute(
            update(UserSavedSearch)
            .where(UserSavedSearch.saved_search_id.in_(saved_search_ids))
            .values(last_notified_at=datetime_util.utcnow())
        )

        logger.info("Queued saved search emails", extra={"job_id": self.job.job_id, **self.metrics})
