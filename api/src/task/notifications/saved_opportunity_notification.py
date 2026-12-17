import logging
import uuid
from enum import StrEnum

from sqlalchemy import insert, update

import src.adapters.db as db
import src.adapters.db.flask_db as flask_db
from src.constants.lookup_constants import JobType, NotificationQueueStatus, NotificationType
from src.db.models.user_models import (
    NotificationJobContent,
    NotificationQueue,
    UserSavedOpportunity,
)
from src.task.ecs_background_task import ecs_background_task
from src.task.notifications.config import EmailNotificationConfig, get_email_config
from src.task.notifications.opportunity_notifcation import SavedOpportunityNotificationCollector
from src.task.task import Task
from src.task.task_blueprint import task_blueprint
from src.util import datetime_util

logger = logging.getLogger(__name__)


@task_blueprint.cli.command(
    "saved-opportunity-notification",
    help="Queue saved opportunity emails for users whose saved opportunities changed",
)
@ecs_background_task(JobType.SAVED_OPPORTUNITY_NOTIFICATION)
@flask_db.with_db_session()
def run_saved_opportunity_notification_task(db_session: db.Session) -> None:
    """Run the saved opportunity notification enqueue task"""
    task = SavedOpportunityNotificationTask(db_session)
    task.run()


class SavedOpportunityNotificationTask(SavedOpportunityNotificationCollector, Task):
    """Queue an email for each user whose saved opportunities changed

    Changes are found the same way as OpportunityNotificationTask: each saved opportunity's
    latest version is compared with the last version before the user's last_notified_at.
    Each user with changes gets one notification_job_content row with their rendered email,
    and one pending notification_queue row. A separate processor sends the emails.

    A saved opportunity's last_notified_at is set when its email is queued, not when it is sent.
    OpportunityNotificationTask only sets it after a successful send, so in this task it means
    "queued", and it is not reset if the processor later fails or suppresses the email.

    As in OpportunityNotificationTask, last_notified_at is also advanced without queuing an email
    for users who disabled saved opportunity emails, and for saved opportunities with no
    earlier version to compare against.

    Users on the suppression list are skipped here as well as by the processor before sending,
    which keeps the recipients the same as OpportunityNotificationTask's.
    """

    class Metrics(StrEnum):
        USERS_QUEUED = "users_queued"
        OPPORTUNITIES_WITH_CHANGES = "opportunities_with_changes"
        TOTAL_OPPORTUNITIES = "total_opportunities"

    def __init__(
        self,
        db_session: db.Session,
        notification_config: EmailNotificationConfig | None = None,
    ) -> None:
        super().__init__(db_session)

        if notification_config is None:
            notification_config = get_email_config()
        self.notification_config = notification_config

    def run_task(self) -> None:
        # Everything is written in a single transaction so a failure partway through
        # leaves no queued emails behind and no saved opportunity marked as notified.
        try:
            self._enqueue_notifications()
        except Exception:
            self.db_session.rollback()
            raise

        self.db_session.commit()

    def _enqueue_notifications(self) -> None:
        if self.job is None:
            raise ValueError("Job is not initialized")

        user_notifications = self.collect_email_notifications()

        self.set_metrics(
            {
                self.Metrics.USERS_QUEUED: len(user_notifications),
                # Counted per user, so an opportunity saved by several users is counted for each
                self.Metrics.OPPORTUNITIES_WITH_CHANGES: sum(
                    len(user_notification.notified_object_ids)
                    for user_notification in user_notifications
                ),
                self.Metrics.TOTAL_OPPORTUNITIES: len(
                    {
                        opportunity_id
                        for user_notification in user_notifications
                        for opportunity_id in user_notification.notified_object_ids
                    }
                ),
            }
        )

        if user_notifications:
            job_contents = [
                NotificationJobContent(
                    notification_job_content_id=uuid.uuid4(),
                    job_id=self.job.job_id,
                    notification_type=NotificationType.OPPORTUNITY_UPDATES,
                    subject=user_notification.subject,
                    email_body=user_notification.content,
                )
                for user_notification in user_notifications
            ]
            self.db_session.add_all(job_contents)
            self.db_session.flush()

            self.db_session.execute(
                insert(NotificationQueue),
                [
                    {
                        "job_content_id": job_content.notification_job_content_id,
                        "user_id": user_notification.user_id,
                        "status": NotificationQueueStatus.PENDING,
                    }
                    for job_content, user_notification in zip(
                        job_contents, user_notifications, strict=True
                    )
                ],
            )

            queued_at = datetime_util.utcnow()
            for user_notification in user_notifications:
                self.db_session.execute(
                    update(UserSavedOpportunity)
                    .where(
                        UserSavedOpportunity.user_id == user_notification.user_id,
                        UserSavedOpportunity.opportunity_id.in_(
                            user_notification.notified_object_ids
                        ),
                    )
                    .values(last_notified_at=queued_at)
                )

        self.mark_email_disabled_opportunities_processed()

        logger.info(
            "Queued saved opportunity emails", extra={"job_id": self.job.job_id, **self.metrics}
        )
