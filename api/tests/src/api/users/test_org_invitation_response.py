from uuid import uuid4

import pytest
from sqlalchemy import func, select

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
from src.db.models.entity_models import OrganizationInvitation
from src.db.models.task_models import JobLog, JobStatus
from src.db.models.user_models import NotificationQueue, Role
from src.task.notifications.config import _reset_email_config
from tests.lib.organization_test_utils import create_user_in_org
from tests.src.db.models import factories
from tests.src.db.models.factories import (
    LinkOrganizationInvitationToRoleFactory,
    OrganizationInvitationFactory,
    RoleFactory,
)


@pytest.fixture(autouse=True)
def user_with_email(user, enable_factory_create):
    factories.LinkExternalUserFactory.create(user=user, email="test@gmail.com")
    return user


def test_org_invitation_response_accepted(
    client, db_session, user, user_auth_token, enable_factory_create
):
    """Test that an invitation can be successfully ACCEPTED by the correct user."""

    # Create an invitation
    inv = OrganizationInvitationFactory.create(invitee_email=user.email)
    # Create multiple roles to assign to user
    roles = RoleFactory.create_batch(3)
    for role in roles:
        LinkOrganizationInvitationToRoleFactory.create(organization_invitation=inv, role=role)

    assert inv.status == OrganizationInvitationStatus.PENDING

    resp = client.post(
        f"/v1/users/{user.user_id}/invitations/{inv.organization_invitation_id}/organizations",
        json={"status": OrganizationInvitationStatus.ACCEPTED},
        headers={"X-SGG-Token": user_auth_token},
    )

    assert resp.status_code == 200

    res = (
        db_session.query(OrganizationInvitation)
        .filter(OrganizationInvitation.organization_invitation_id == inv.organization_invitation_id)
        .first()
    )
    # Verify status
    assert res.status == OrganizationInvitationStatus.ACCEPTED

    # Verify user data
    assert res.invitee_user_id == user.user_id
    assert res.invitee_email == user.email
    assert len(user.organization_users) == 1
    assert user.organization_users[0].user_id == user.user_id
    assert {role.role_id for role in user.organization_users[0].roles} == {
        role.role_id for role in inv.linked_roles
    }

    # Verify response data
    data = resp.get_json()["data"]
    assert data["status"] == OrganizationInvitationStatus.ACCEPTED
    assert data["responded_at"] == res.accepted_at.isoformat()

    # Verify audit history recorded
    org = inv.organization
    assert len(org.organization_audits) == 1
    assert org.organization_audits[0].user.user_id == user.user_id
    assert org.organization_audits[0].organization_audit_event == OrganizationAuditEvent.USER_ADDED


def test_org_invitation_response_rejected(
    client, db_session, user, user_auth_token, enable_factory_create
):
    """Test that an invitation can be successfully REJECTED by the correct user."""
    # Create an invitation with role
    inv = OrganizationInvitationFactory.create(invitee_email=user.email)
    LinkOrganizationInvitationToRoleFactory.create(organization_invitation=inv)
    assert inv.status == OrganizationInvitationStatus.PENDING

    resp = client.post(
        f"/v1/users/{user.user_id}/invitations/{inv.organization_invitation_id}/organizations",
        json={"status": OrganizationInvitationStatus.REJECTED},
        headers={"X-SGG-Token": user_auth_token},
    )

    assert resp.status_code == 200

    res = (
        db_session.query(OrganizationInvitation)
        .filter(OrganizationInvitation.organization_invitation_id == inv.organization_invitation_id)
        .first()
    )
    # Verify status
    assert res.status == OrganizationInvitationStatus.REJECTED

    # Verify user data
    assert res.invitee_user_id == user.user_id
    assert res.invitee_email == user.email
    assert not user.organization_users

    # Verify response data
    data = resp.get_json()["data"]
    assert data["status"] == OrganizationInvitationStatus.REJECTED
    assert data["responded_at"] == res.rejected_at.isoformat()

    # Verify user added audit event was not created
    user_added_audits = [
        audit
        for audit in inv.organization.organization_audits
        if audit.audit_event == OrganizationAuditEvent.USER_ADDED
    ]
    assert len(user_added_audits) == 0


def test_org_invitation_response_404_invitation(client, db_session, user, user_auth_token):
    """Test that responding to a non-existent invitation returns a 404 error."""
    resp = client.post(
        f"/v1/users/{user.user_id}/invitations/{uuid4()}/organizations",
        json={"status": OrganizationInvitationStatus.REJECTED},
        headers={"X-SGG-Token": user_auth_token},
    )
    assert resp.status_code == 404
    assert resp.get_json()["message"] == "Invitation not found"


def test_org_invitation_response_403_email(client, db_session, user, user_auth_token):
    """Test that a user whose email does not match the invitation's invitee_email
    cannot respond to the invitation."""
    # Create an invitation with role
    inv = OrganizationInvitationFactory.create()
    LinkOrganizationInvitationToRoleFactory.create(organization_invitation=inv)

    assert inv.status == OrganizationInvitationStatus.PENDING
    resp = client.post(
        f"/v1/users/{user.user_id}/invitations/{inv.organization_invitation_id}/organizations",
        json={"status": OrganizationInvitationStatus.REJECTED},
        headers={"X-SGG-Token": user_auth_token},
    )

    assert resp.status_code == 403
    assert (
        resp.get_json()["message"]
        == "Forbidden, invitation email does not match user's email on record"
    )


@pytest.mark.parametrize(
    "current_status",
    [
        OrganizationInvitationStatus.REJECTED,
        OrganizationInvitationStatus.ACCEPTED,
        OrganizationInvitationStatus.EXPIRED,
    ],
)
def test_org_invitation_response_422_status(
    client, db_session, user, user_auth_token, current_status
):
    """Test that responding to an invitation that is not pending or is expired
    returns a 422 error."""
    # Create an invitation with role
    inv = OrganizationInvitationFactory.create(invitee_email=user.email, is_accepted=True)

    resp = client.post(
        f"/v1/users/{user.user_id}/invitations/{inv.organization_invitation_id}/organizations",
        json={"status": OrganizationInvitationStatus.REJECTED},
        headers={"X-SGG-Token": user_auth_token},
    )

    assert resp.status_code == 422
    assert (
        resp.get_json()["message"]
        == f"Invitation cannot be responded to; current status is {OrganizationInvitationStatus.ACCEPTED}"
    )


def test_org_invitation_response_invalid_status(client, db_session, user, user_auth_token):
    """Test that sending an invalid status in the request returns a 422 error."""
    # Create an invitation with role
    inv = OrganizationInvitationFactory.create(invitee_email=user.email, is_accepted=True)

    resp = client.post(
        f"/v1/users/{user.user_id}/invitations/{inv.organization_invitation_id}/organizations",
        json={"status": OrganizationInvitationStatus.PENDING},
        headers={"X-SGG-Token": user_auth_token},
    )
    assert resp.status_code == 422


def test_org_invitation_response_422_invitee_user_id(
    client,
    db_session,
    user,
    user_auth_token,
):
    """Test that if an ivitee_user_id has already been set it throws an error"""
    # Create an invitation with role
    inv = OrganizationInvitationFactory.create(
        invitee_user_id=user.user_id, invitee_email=user.email, is_accepted=True
    )

    resp = client.post(
        f"/v1/users/{user.user_id}/invitations/{inv.organization_invitation_id}/organizations",
        json={"status": OrganizationInvitationStatus.REJECTED},
        headers={"X-SGG-Token": user_auth_token},
    )

    assert resp.status_code == 422
    assert resp.get_json()["message"] == "Invitation has already been responded to"


def test_org_invitation_with_collaborator_role_adds_application_roles(
    client, db_session, user, user_auth_token, enable_factory_create
):
    inv = OrganizationInvitationFactory.create(invitee_email=user.email)
    roles = RoleFactory.create_batch(3)
    for role in roles:
        LinkOrganizationInvitationToRoleFactory.create(organization_invitation=inv, role=role)
    collaborator_role = db_session.execute(
        select(Role).where(Role.role_id == ORG_COLLABORATOR_ID)
    ).scalar_one()
    LinkOrganizationInvitationToRoleFactory.create(
        organization_invitation=inv, role=collaborator_role
    )

    assert inv.status == OrganizationInvitationStatus.PENDING

    resp = client.post(
        f"/v1/users/{user.user_id}/invitations/{inv.organization_invitation_id}/organizations",
        json={"status": OrganizationInvitationStatus.ACCEPTED},
        headers={"X-SGG-Token": user_auth_token},
    )

    assert resp.status_code == 200

    res = (
        db_session.query(OrganizationInvitation)
        .filter(OrganizationInvitation.organization_invitation_id == inv.organization_invitation_id)
        .first()
    )
    # Verify status
    assert res.status == OrganizationInvitationStatus.ACCEPTED

    expected_roles = [r.role_id for r in user.organization_users[0].roles]
    # No duplicate roles
    assert len(expected_roles) == len(set(expected_roles))

    assert MODIFY_APPLICATIONS_ID in expected_roles
    assert VIEW_APPLICATIONS_ID in expected_roles
    assert SUBMIT_APPLICATIONS_ID in expected_roles
    assert ORG_COLLABORATOR_ID in expected_roles


def test_org_invitation_with_admin_role_does_not_add_application_roles(
    client, db_session, user, user_auth_token, enable_factory_create
):
    inv = OrganizationInvitationFactory.create(invitee_email=user.email)
    admin_role = db_session.execute(select(Role).where(Role.role_id == ORG_ADMIN_ID)).scalar_one()
    LinkOrganizationInvitationToRoleFactory.create(organization_invitation=inv, role=admin_role)

    assert inv.status == OrganizationInvitationStatus.PENDING

    resp = client.post(
        f"/v1/users/{user.user_id}/invitations/{inv.organization_invitation_id}/organizations",
        json={"status": OrganizationInvitationStatus.ACCEPTED},
        headers={"X-SGG-Token": user_auth_token},
    )

    assert resp.status_code == 200

    res = (
        db_session.query(OrganizationInvitation)
        .filter(OrganizationInvitation.organization_invitation_id == inv.organization_invitation_id)
        .first()
    )
    # Verify status
    assert res.status == OrganizationInvitationStatus.ACCEPTED

    expected_roles = [r.role_id for r in user.organization_users[0].roles]
    assert len(expected_roles) == 1
    assert ORG_ADMIN_ID in expected_roles


def test_org_invitation_with_collaborator_roles_only_add_roles_once(
    client, db_session, user, user_auth_token, enable_factory_create
):
    inv = OrganizationInvitationFactory.create(invitee_email=user.email)
    roles = RoleFactory.create_batch(3)
    for role in roles:
        LinkOrganizationInvitationToRoleFactory.create(organization_invitation=inv, role=role)
    collaborator_role = db_session.execute(
        select(Role).where(Role.role_id == ORG_COLLABORATOR_ID)
    ).scalar_one()
    view_applications = db_session.execute(
        select(Role).where(Role.role_id == VIEW_APPLICATIONS_ID)
    ).scalar_one()
    LinkOrganizationInvitationToRoleFactory.create(
        organization_invitation=inv, role=collaborator_role
    )
    LinkOrganizationInvitationToRoleFactory.create(
        organization_invitation=inv, role=view_applications
    )

    assert inv.status == OrganizationInvitationStatus.PENDING

    resp = client.post(
        f"/v1/users/{user.user_id}/invitations/{inv.organization_invitation_id}/organizations",
        json={"status": OrganizationInvitationStatus.ACCEPTED},
        headers={"X-SGG-Token": user_auth_token},
    )

    assert resp.status_code == 200

    res = (
        db_session.query(OrganizationInvitation)
        .filter(OrganizationInvitation.organization_invitation_id == inv.organization_invitation_id)
        .first()
    )
    # Verify status
    assert res.status == OrganizationInvitationStatus.ACCEPTED

    expected_roles = [r.role_id for r in user.organization_users[0].roles]
    # No duplicate roles
    assert len(expected_roles) == len(set(expected_roles))

    assert MODIFY_APPLICATIONS_ID in expected_roles
    assert VIEW_APPLICATIONS_ID in expected_roles
    assert SUBMIT_APPLICATIONS_ID in expected_roles
    assert ORG_COLLABORATOR_ID in expected_roles


def _create_invitation_for_role(db_session, user, role_id, organization=None):
    """Create a pending invitation for the user with the given static role"""
    kwargs = {"invitee_email": user.email}
    if organization is not None:
        kwargs["organization"] = organization
    inv = OrganizationInvitationFactory.create(**kwargs)
    role = db_session.execute(select(Role).where(Role.role_id == role_id)).scalar_one()
    LinkOrganizationInvitationToRoleFactory.create(organization_invitation=inv, role=role)
    return inv


def _accept_invitation(client, user, user_auth_token, inv):
    return client.post(
        f"/v1/users/{user.user_id}/invitations/{inv.organization_invitation_id}/organizations",
        json={"status": OrganizationInvitationStatus.ACCEPTED},
        headers={"X-SGG-Token": user_auth_token},
    )


def _queued_emails(db_session, user_ids):
    """Queue rows created for the given users"""
    return (
        db_session.execute(select(NotificationQueue).where(NotificationQueue.user_id.in_(user_ids)))
        .scalars()
        .all()
    )


def test_collaborator_acceptance_queues_email_for_all_admins(
    client, db_session, user, user_auth_token, enable_factory_create, monkeypatch
):
    """An email is queued for every admin of the organization when a Collaborator accepts"""
    monkeypatch.setenv("FRONTEND_BASE_URL", "http://localhost:3000")
    _reset_email_config()
    factories.UserProfileFactory.create(user=user, first_name="Jane", last_name="Doe")
    organization = factories.OrganizationFactory.create(
        sam_gov_entity__legal_business_name="Smith & Sons"
    )
    admin_role = db_session.execute(select(Role).where(Role.role_id == ORG_ADMIN_ID)).scalar_one()
    admin_1, _, _ = create_user_in_org(db_session, organization=organization, role=admin_role)
    admin_2, _, _ = create_user_in_org(db_session, organization=organization, role=admin_role)
    # A member who isn't an admin is not emailed
    member, _, _ = create_user_in_org(db_session, organization=organization)
    inv = _create_invitation_for_role(db_session, user, ORG_COLLABORATOR_ID, organization)

    resp = _accept_invitation(client, user, user_auth_token, inv)

    assert resp.status_code == 200
    queued = _queued_emails(db_session, [admin_1.user_id, admin_2.user_id, member.user_id])
    assert sorted(str(row.user_id) for row in queued) == sorted(
        [str(admin_1.user_id), str(admin_2.user_id)]
    )
    assert all(row.status == NotificationQueueStatus.PENDING for row in queued)

    # Both admins share one job and one email
    assert queued[0].job_content_id == queued[1].job_content_id
    job_content = queued[0].job_content
    assert job_content.notification_type == NotificationType.ORG_INVITATION_ACCEPTED
    assert job_content.job.job_type == "OrgInvitationAcceptedEmail"
    assert job_content.job.job_status == JobStatus.COMPLETED
    assert job_content.subject == "User accepted invitation to join Smith & Sons in SimplerGrants"
    expected_html = f"""
<html>
<body>
<p>Hello,</p>

<p>The user <strong>Jane Doe</strong> has accepted the invitation to join <strong>Smith &amp; Sons</strong> in SimplerGrants.</p>

<p>Here's how to complete their user permissions settings:</p>
<ol>
<li>Go to <a href="http://localhost:3000/workspace/organizations/{organization.organization_id}/manage-users/{user.user_id}/manage-permissions" target="_blank">this user's SimplerGrants Manage Permissions page</a> and make any necessary changes to their application access, label them as external, and more.</li>
<li>After you save the user's permission updates, the user will be automatically notified of these changes.</li>
</ol>

<p>The SimplerGrants Team</p>

<p><a href="http://localhost:3000" target="_blank">http://localhost:3000</a></p>
</body>
</html>
"""
    assert job_content.email_body == expected_html


def test_collaborator_acceptance_email_falls_back_to_email_without_profile(
    client, db_session, user, user_auth_token, enable_factory_create
):
    """The user's email is shown when they have no profile name"""
    admin, organization, _ = create_user_in_org(
        db_session,
        role=db_session.execute(select(Role).where(Role.role_id == ORG_ADMIN_ID)).scalar_one(),
    )
    inv = _create_invitation_for_role(db_session, user, ORG_COLLABORATOR_ID, organization)

    resp = _accept_invitation(client, user, user_auth_token, inv)

    assert resp.status_code == 200
    queued = _queued_emails(db_session, [admin.user_id])
    assert len(queued) == 1
    assert (
        "The user <strong>test@gmail.com</strong> has accepted" in queued[0].job_content.email_body
    )


def test_admin_acceptance_queues_no_email(
    client, db_session, user, user_auth_token, enable_factory_create
):
    """No email is queued when the accepting user is an Admin"""
    admin, organization, _ = create_user_in_org(
        db_session,
        role=db_session.execute(select(Role).where(Role.role_id == ORG_ADMIN_ID)).scalar_one(),
    )
    inv = _create_invitation_for_role(db_session, user, ORG_ADMIN_ID, organization)

    resp = _accept_invitation(client, user, user_auth_token, inv)

    assert resp.status_code == 200
    assert _queued_emails(db_session, [admin.user_id]) == []


def test_collaborator_acceptance_without_admins_queues_no_email(
    client, db_session, user, user_auth_token, enable_factory_create
):
    """No email job is created when the organization has no admins"""
    inv = _create_invitation_for_role(db_session, user, ORG_COLLABORATOR_ID)
    job_count_stmt = select(func.count()).where(JobLog.job_type == "OrgInvitationAcceptedEmail")
    job_count_before = db_session.execute(job_count_stmt).scalar_one()

    resp = _accept_invitation(client, user, user_auth_token, inv)

    assert resp.status_code == 200
    assert db_session.execute(job_count_stmt).scalar_one() == job_count_before
