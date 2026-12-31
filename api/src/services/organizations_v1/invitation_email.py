import html
import logging

from src.db.models.entity_models import Organization, OrganizationInvitation
from src.task.notifications.config import EmailNotificationConfig

logger = logging.getLogger(__name__)

# Invitation expires after 7 days
INVITATION_EXPIRY_DAYS = 7


def build_invitation_email(
    invitation: OrganizationInvitation, organization: Organization, config: EmailNotificationConfig
) -> tuple[str, str]:
    """Build the email subject and content for an organization invitation.

    Args:
        invitation: The invitation record
        organization: The organization the user is being invited to
        config: Email configuration containing frontend_base_url

    Returns:
        tuple[str, str]: (subject, html_content)
    """
    org_name = organization.organization_name or "an organization"
    subject = f"You've been invited to join {org_name} in SimplerGrants"
    escaped_org_name = html.escape(org_name)

    content = f"""
<html>
<body>
<p>Hello,</p>

<p>You've been invited to join <strong>{escaped_org_name}</strong> in SimplerGrants, we're glad you're here.</p>

<p>Here's how to get started:</p>
<ol>
<li>Go to <a href="{config.frontend_base_url}/workspace" target="_blank">your Simpler.Grants.gov Dashboard</a> and sign in (top right) using your Login.gov email and password. If you don't have an account yet, you'll be guided to create one.</li>
<li>After signing in, a message will be waiting for you. Select "Accept" to join this organization. Once you accept, you'll have access to the organization roster, organization details, and more.</li>
<li>After you accept, your administrator will be automatically notified to set your application(s) access.</li>
</ol>

<p>Alternatively, you can "Reject" this invitation and not join this organization. This invitation expires in {INVITATION_EXPIRY_DAYS} days.</p>

<p>If you run into anything unexpected, you can always reach out to this organization's eBizPOC.</p>

<p>Welcome!</p>

<p>The SimplerGrants Team</p>

<p><a href="{config.frontend_base_url}" target="_blank">{config.frontend_base_url}</a></p>
</body>
</html>
"""

    return subject, content
