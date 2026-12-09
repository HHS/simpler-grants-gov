from sqlalchemy import select

from src.constants.lookup_constants import NotificationType
from src.db.models.user_models import NotificationJobContent
from tests.src.db.models.factories import JobLogFactory, NotificationJobContentFactory


class TestNotificationJobContent:
    def test_create(self, enable_factory_create):
        """Factory creates a row linked to a job_log entry"""
        content = NotificationJobContentFactory.create()

        assert content.job_id == content.job.job_id
        assert content.notification_type == NotificationType.ALL_NEW_OPPORTUNITIES
        assert content.subject
        assert content.email_body

    def test_multiple_rows_per_job(self, enable_factory_create, db_session):
        """One job can store several content rows"""
        job = JobLogFactory.create()
        NotificationJobContentFactory.create_batch(3, job=job)

        rows = (
            db_session
            .execute(
                select(NotificationJobContent).where(NotificationJobContent.job_id == job.job_id)
            )
            .scalars()
            .all()
        )

        assert len(rows) == 3
        assert len({row.notification_job_content_id for row in rows}) == 3
