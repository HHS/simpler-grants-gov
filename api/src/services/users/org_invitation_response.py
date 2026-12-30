import logging
from uuid import UUID

from sqlalchemy import insert, select
from sqlalchemy.orm import selectinload

from src.adapters import db
from src.api.route_utils import raise_flask_error
from src.constants.lookup_constants import (
    NotificationQueueStatus,
    NotificationType,
    OrganizationAuditEvent,
    OrganizationInvitationStatus,
)
from src.constants.static_role_values import (
    MODIFY_APPLICATIONS_ID,
    ORG_ADMIN_ID,
    ORG_COLLABORATOR_ID,
    SUBMIT_APPLICATIONS_ID,
    VIEW_APPLICATIONS_ID,
)
from src.db.models.entity_models import (
    LinkOrganizationInvitationToRole,
    Organization,
    OrganizationInvitation,
)
from src.db.models.task_models import JobLog, JobStatus
from src.db.models.user_models import (
    NotificationJobContent,
    NotificationQueue,
    OrganizationUser,
    OrganizationUserRole,
    User,
)
from src.services.organizations_v1.invitation_email import build_invitation_accepted_email
from src.services.organizations_v1.organization_audit import add_audit_event
from src.task.notifications.config import get_email_config
from src.util.datetime_util import utcnow

logger = logging.getLogger(__name__)


def _queue_invitation_accepted_emails(
    db_session: db.Session, invitation: OrganizationInvitation, accepted_user: User
) -> None:
    """Queue an email to every admin of the organization that a Collaborator accepted
    their invitation. The notification queue processor sends the emails.
    """
    admin_user_ids = (
        db_session.execute(
            select(OrganizationUser.user_id)
            .join(
                OrganizationUserRole,
                OrganizationUserRole.organization_user_id == OrganizationUser.organization_user_id,
            )
            .where(OrganizationUser.organization_id == invitation.organization_id)
            .where(OrganizationUserRole.role_id == ORG_ADMIN_ID)
        )
        .scalars()
        .all()
    )
    log_extra = {"invitation_id": invitation.organization_invitation_id}

    if not admin_user_ids:
        logger.info("No organization admins to email about accepted invitation", extra=log_extra)
        return

    subject, content = build_invitation_accepted_email(
        invitation, accepted_user, get_email_config()
    )

    # Queued emails are grouped under a job, so record this send as a completed job
    job = JobLog(job_type="OrgInvitationAcceptedEmail", job_status=JobStatus.COMPLETED)
    job_content = NotificationJobContent(
        job=job,
        notification_type=NotificationType.ORG_INVITATION_ACCEPTED,
        subject=subject,
        email_body=content,
    )
    db_session.add(job_content)
    db_session.flush()

    db_session.execute(
        insert(NotificationQueue),
        [
            {
                "job_content_id": job_content.notification_job_content_id,
                "user_id": user_id,
                "status": NotificationQueueStatus.PENDING,
            }
            for user_id in admin_user_ids
        ],
    )
    logger.info(
        "Queued invitation accepted emails",
        extra=log_extra | {"job_id": job.job_id, "admin_count": len(admin_user_ids)},
    )


def org_invitation_response(
    db_session: db.Session, user: User, invitation_id: UUID, json_data: dict
) -> OrganizationInvitation:
    """
        Handle a user's response to an organization invitation.
         This function allows a user to ACCEPT or REJECT an invitation to join an organization.
    It validates that the invitation exists, is still pending, is not expired, and that the
    responding user matches the invitee's ID and email on record. Depending on the response:

    - ACCEPTED: Adds the user to the organization, assigns any linked roles, and updates the accepted timestamp and sets the invitee_user_id.
    - REJECTED: Updates the rejected timestamp and sets the invitee_user_id.

    """

    # Fetch invitation
    invitation = db_session.execute(
        select(OrganizationInvitation)
        .options(
            selectinload(OrganizationInvitation.organization).selectinload(
                Organization.sam_gov_entity
            )
        )
        .options(
            selectinload(OrganizationInvitation.linked_roles).selectinload(
                LinkOrganizationInvitationToRole.role
            )
        )
        .where(OrganizationInvitation.organization_invitation_id == invitation_id)
    ).scalar_one_or_none()
    # Validate invitation
    if not invitation:
        raise_flask_error(404, "Invitation not found")

    # Validate invitee_user_id has not been set
    if invitation.invitee_user_id is not None:
        raise_flask_error(422, "Invitation has already been responded to")

    # Verify responder email
    if user.email != invitation.invitee_email:
        raise_flask_error(403, "Forbidden, invitation email does not match user's email on record")

    # Validate status
    if invitation.status != OrganizationInvitationStatus.PENDING or invitation.is_expired:
        raise_flask_error(
            422, f"Invitation cannot be responded to; current status is {invitation.status}"
        )

    status = json_data.get("status")
    now = utcnow()
    if status == OrganizationInvitationStatus.ACCEPTED:
        # Create organization user and assign role
        org_user = OrganizationUser(
            organization_id=invitation.organization_id,
            user=user,
        )
        db_session.add(org_user)

        # A Collaborator invitation also implicitly grants the granular
        # application roles. Skip any the invitation already carries so we
        # don't insert duplicate (organization_user_id, role_id) rows.
        role_ids_to_add = {r.role_id for r in invitation.linked_roles}
        is_collaborator = ORG_COLLABORATOR_ID in role_ids_to_add
        if is_collaborator:
            role_ids_to_add.update(
                [
                    VIEW_APPLICATIONS_ID,
                    MODIFY_APPLICATIONS_ID,
                    SUBMIT_APPLICATIONS_ID,
                ]
            )
        for role_id in set(role_ids_to_add):
            org_user_role = OrganizationUserRole(organization_user=org_user, role_id=role_id)
            db_session.add(org_user_role)

        # Update response time
        invitation.accepted_at = now
        # When a user accepts an invitation, add an audit event.
        add_audit_event(
            db_session=db_session,
            organization=invitation.organization,
            user=user,
            audit_event=OrganizationAuditEvent.USER_ADDED,
        )
        # Admins only need to set permissions for Collaborators, not for other Admins
        if is_collaborator:
            _queue_invitation_accepted_emails(db_session, invitation, user)
    if status == OrganizationInvitationStatus.REJECTED:
        # Update response time
        invitation.rejected_at = now

    invitation.invitee_user_id = user.user_id
    db_session.add(invitation)
    return invitation
