import pytest

from src.constants.email_constants import EmailType
from src.constants.lookup_constants import NotificationType
from src.task.notifications.constants import NotificationReason


@pytest.mark.parametrize("notification_reason", NotificationReason)
def test_every_notification_reason_has_an_email_type(notification_reason):
    """BaseNotificationTask tags each email with the EmailType matching its notification reason"""
    assert EmailType(notification_reason) == notification_reason


@pytest.mark.parametrize("notification_type", NotificationType)
def test_every_notification_type_has_an_email_type(notification_type):
    """The notification queue processor tags each email with the EmailType matching its notification type"""
    assert EmailType(notification_type) == notification_type


def test_closing_date_reminder_notification_type_maps_to_closing_date_reminder_email_type():
    """Closing date reminder content keeps the existing closing_date_reminder SES tag and metrics"""
    assert EmailType(NotificationType.CLOSING_DATE_REMINDER) == EmailType.CLOSING_DATE_REMINDER
