from datetime import datetime, timedelta, timezone
from unittest.mock import patch
from uuid import UUID, uuid4

import pytest

from src.constants.email_constants import EmailType
from src.constants.lookup_constants import Privilege, RoleType
from src.db.models.entity_models import LinkOrganizationInvitationToRole, OrganizationInvitation
from src.db.models.user_models import OrganizationUser
from src.task.notifications.config import _reset_email_config
from tests.lib.organization_test_utils import create_user_in_org, create_user_not_in_org
from tests.src.db.models.factories import (
    LinkOrganizationInvitationToRoleFactory,
    OrganizationFactory,
    OrganizationInvitationFactory,
    RoleFactory,
    SamGovEntityFactory,
)


class TestCreateOrganizationInvitation:
    """Test POST /v1/organizations/:organization_id/invitations endpoint"""

    @pytest.fixture
    def admin_role(self):
        return RoleFactory.create(
            privileges={Privilege.MANAGE_ORG_MEMBERS, Privilege.VIEW_ORG_MEMBERSHIP},
            is_core=True,
            role_types=[RoleType.ORGANIZATION],
        )

    @pytest.fixture
    def member_role(self):
        return RoleFactory.create(
            privileges={
                Privilege.VIEW_ORG_MEMBERSHIP,
                Privilege.VIEW_APPLICATION,
                Privilege.SUBMIT_APPLICATION,
                Privilege.LIST_APPLICATION,
            },
            is_core=True,
            role_types=[RoleType.ORGANIZATION],
        )

    @pytest.fixture
    def limited_role(self):
        return RoleFactory.create(
            privileges={
                Privilege.VIEW_APPLICATION,
                Privilege.SUBMIT_APPLICATION,
                Privilege.LIST_APPLICATION,
            },
            is_core=True,
            role_types=[RoleType.ORGANIZATION],
        )

    def test_create_invitation_single_role_success(
        self,
        client,
        db_session,
        enable_factory_create,
        admin_role,
        member_role,
        ses_client,
        get_sent_emails,
    ):
        """Should successfully create invitation with single role"""
        # Create admin user in organization
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)

        # Make request
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": "newuser@example.com",
                "role_ids": [str(member_role.role_id)],
            },
        )

        assert resp.status_code == 200
        data = resp.get_json()["data"]

        # Verify response structure
        assert data["organization_id"] == str(organization.organization_id)
        assert data["invitee_email"] == "newuser@example.com"
        assert data["status"] == "pending"
        assert "expires_at" in data
        assert "created_at" in data
        assert len(data["roles"]) == 1
        assert data["roles"][0]["role_id"] == str(member_role.role_id)
        assert data["roles"][0]["role_name"] == member_role.role_name

        # Verify database records created
        invitation = (
            db_session.query(OrganizationInvitation)
            .filter(OrganizationInvitation.invitee_email == "newuser@example.com")
            .first()
        )
        assert invitation is not None
        assert invitation.organization_id == organization.organization_id
        assert invitation.inviter_user_id == admin_user.user_id

        # Verify role association created
        role_links = (
            db_session.query(LinkOrganizationInvitationToRole)
            .filter(
                LinkOrganizationInvitationToRole.organization_invitation_id
                == invitation.organization_invitation_id
            )
            .all()
        )
        assert len(role_links) == 1
        assert role_links[0].role_id == member_role.role_id

        # Verify email was sent
        emails = get_sent_emails()
        assert len(emails) == 1
        assert emails[0].destinations["ToAddresses"] == ["newuser@example.com"]

    def test_create_invitation_multiple_roles_success(
        self, client, db_session, enable_factory_create, admin_role, member_role, limited_role
    ):
        """Should successfully create invitation with multiple roles"""
        # Create admin user in organization
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)

        role_ids = [str(member_role.role_id), str(limited_role.role_id)]

        # Make request
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": "multiuser@example.com",
                "role_ids": role_ids,
            },
        )

        assert resp.status_code == 200
        data = resp.get_json()["data"]

        # Verify response has both roles
        assert len(data["roles"]) == 2
        returned_role_ids = {role["role_id"] for role in data["roles"]}
        assert returned_role_ids == set(role_ids)

        # Verify database has both role associations
        invitation = (
            db_session.query(OrganizationInvitation)
            .filter(OrganizationInvitation.invitee_email == "multiuser@example.com")
            .first()
        )
        role_links = (
            db_session.query(LinkOrganizationInvitationToRole)
            .filter(
                LinkOrganizationInvitationToRole.organization_invitation_id
                == invitation.organization_invitation_id
            )
            .all()
        )
        assert len(role_links) == 2
        db_role_ids = {str(link.role_id) for link in role_links}
        assert db_role_ids == set(role_ids)

    def test_create_invitation_when_previous_expired(
        self, client, db_session, enable_factory_create, admin_role, member_role
    ):
        """Should allow creating new invitation when previous one is expired"""
        # Create admin user in organization
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)

        # Create expired invitation
        expired_invitation = OrganizationInvitationFactory.create(
            organization=organization,
            invitee_email="expired@example.com",
            is_expired=True,
        )
        LinkOrganizationInvitationToRoleFactory.create(
            organization_invitation=expired_invitation, role=member_role
        )

        # Make request for same email
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": "expired@example.com",
                "role_ids": [str(member_role.role_id)],
            },
        )

        assert resp.status_code == 200
        data = resp.get_json()["data"]
        assert data["invitee_email"] == "expired@example.com"
        assert data["status"] == "pending"

        # Verify we now have two invitations for this email
        invitations = (
            db_session.query(OrganizationInvitation)
            .filter(OrganizationInvitation.invitee_email == "expired@example.com")
            .all()
        )
        assert len(invitations) == 2

    def test_create_invitation_when_previous_rejected(
        self, client, db_session, enable_factory_create, admin_role, member_role
    ):
        """Should allow creating new invitation when previous one was rejected"""
        # Create admin user in organization
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)

        # Create rejected invitation
        rejected_invitation = OrganizationInvitationFactory.create(
            organization=organization,
            invitee_email="rejected@example.com",
            is_rejected=True,
        )
        LinkOrganizationInvitationToRoleFactory.create(
            organization_invitation=rejected_invitation, role=member_role
        )

        # Make request for same email
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": "rejected@example.com",
                "role_ids": [str(member_role.role_id)],
            },
        )

        assert resp.status_code == 200
        data = resp.get_json()["data"]
        assert data["invitee_email"] == "rejected@example.com"
        assert data["status"] == "pending"

    def test_create_invitation_after_user_removed(
        self, client, db_session, enable_factory_create, admin_role, member_role
    ):
        """Should allow re-inviting a user who accepted an invitation and was then removed"""
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)
        invitee, invitee_token = create_user_not_in_org(db_session)

        def invite_and_accept():
            invite_resp = client.post(
                f"/v1/organizations/{organization.organization_id}/invitations",
                headers={"X-SGG-Token": token},
                json={"invitee_email": invitee.email, "role_ids": [str(member_role.role_id)]},
            )
            assert invite_resp.status_code == 200
            invitation_id = invite_resp.get_json()["data"]["organization_invitation_id"]
            accept_resp = client.post(
                f"/v1/users/{invitee.user_id}/invitations/{invitation_id}/organizations",
                headers={"X-SGG-Token": invitee_token},
                json={"status": "accepted"},
            )
            assert accept_resp.status_code == 200

        invite_and_accept()
        remove_resp = client.delete(
            f"/v1/organizations/{organization.organization_id}/users/{invitee.user_id}",
            headers={"X-SGG-Token": token},
        )
        assert remove_resp.status_code == 200
        invite_and_accept()

        # The earlier accepted invitation is kept alongside the new one
        invitations = (
            db_session.query(OrganizationInvitation)
            .filter(OrganizationInvitation.invitee_email == invitee.email)
            .all()
        )
        assert [invitation.status for invitation in invitations] == ["accepted", "accepted"]
        assert (
            db_session.query(OrganizationUser)
            .filter(
                OrganizationUser.organization_id == organization.organization_id,
                OrganizationUser.user_id == invitee.user_id,
            )
            .count()
            == 1
        )

    def test_create_invitation_422_member_with_accepted_invitation(
        self, client, db_session, enable_factory_create, admin_role, member_role
    ):
        """Should still block a current member whose earlier invitation was accepted"""
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)
        existing_member, _, _ = create_user_in_org(
            db_session=db_session, organization=organization, role=member_role
        )
        OrganizationInvitationFactory.create(
            organization=organization,
            invitee_email=existing_member.email,
            is_accepted=True,
        )

        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": existing_member.email,
                "role_ids": [str(member_role.role_id)],
            },
        )
        assert resp.status_code == 422
        assert "already a member" in resp.get_json()["message"]

    def test_create_invitation_401_no_token(self, client, enable_factory_create):
        """Should return 401 when no authentication token provided"""
        resp = client.post(
            f"/v1/organizations/{uuid4()}/invitations",
            json={
                "invitee_email": "test@example.com",
                "role_ids": [str(uuid4())],
            },
        )
        assert resp.status_code == 401

    def test_create_invitation_401_invalid_token(self, client, enable_factory_create):
        """Should return 401 when invalid authentication token provided"""
        resp = client.post(
            f"/v1/organizations/{uuid4()}/invitations",
            headers={"X-SGG-Token": "invalid-token"},
            json={
                "invitee_email": "test@example.com",
                "role_ids": [str(uuid4())],
            },
        )
        assert resp.status_code == 401

    def test_create_invitation_403_insufficient_privileges(
        self, client, db_session, enable_factory_create, limited_role, member_role
    ):
        """Should return 403 when user lacks MANAGE_ORG_MEMBERS privilege"""
        # Create user with limited privileges
        user, organization, token = create_user_in_org(db_session=db_session, role=limited_role)

        # Make request
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": "test@example.com",
                "role_ids": [str(member_role.role_id)],
            },
        )
        assert resp.status_code == 403

    def test_create_invitation_403_not_organization_member(
        self, client, db_session, enable_factory_create, admin_role, member_role
    ):
        """Should return 403 when user is not a member of the organization"""
        # Create user not in any organization
        user, token = create_user_not_in_org(db_session)

        # Create organization (user is NOT a member)
        organization = OrganizationFactory.create()

        # Make request
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": "test@example.com",
                "role_ids": [str(member_role.role_id)],
            },
        )
        assert resp.status_code == 403

    def test_create_invitation_404_organization_not_found(
        self, client, db_session, enable_factory_create, admin_role, member_role
    ):
        """Should return 404 when organization does not exist"""
        # Create user (doesn't need to be in any organization for this test)
        user, token = create_user_not_in_org(db_session)

        # Try to create invitation for non-existent organization
        resp = client.post(
            f"/v1/organizations/{uuid4()}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": "test@example.com",
                "role_ids": [str(member_role.role_id)],
            },
        )
        assert resp.status_code == 404

    def test_create_invitation_404_invalid_role_ids(
        self, client, db_session, enable_factory_create, admin_role, member_role
    ):
        """Should return 404 when role IDs don't exist"""
        # Create admin user in organization
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)

        # Make request with non-existent role ID
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": "test@example.com",
                "role_ids": [str(uuid4())],
            },
        )
        assert resp.status_code == 404

    def test_create_invitation_404_mixed_valid_invalid_role_ids(
        self, client, db_session, enable_factory_create, admin_role, member_role
    ):
        """Should return 404 when some role IDs are valid and some are not"""
        # Create admin user in organization
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)

        # Make request with mix of valid and invalid role IDs
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": "test@example.com",
                "role_ids": [str(member_role.role_id), str(uuid4())],
            },
        )
        assert resp.status_code == 404

    def test_create_invitation_422_duplicate_active_invitation(
        self, client, db_session, enable_factory_create, admin_role, member_role
    ):
        """Should return 422 when active invitation already exists for email"""
        # Create admin user in organization
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)
        # Create expired invitation
        expired_invitation = OrganizationInvitationFactory.create(
            organization=organization,
            invitee_email="pending@example.com",
        )
        LinkOrganizationInvitationToRoleFactory.create(
            organization_invitation=expired_invitation, role=member_role
        )
        # Create pending invitation
        pending_invitation = OrganizationInvitationFactory.create(
            organization=organization,
            invitee_email="pending@example.com",
        )
        LinkOrganizationInvitationToRoleFactory.create(
            organization_invitation=pending_invitation, role=member_role
        )

        # Try to create another invitation for same email
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": "pending@example.com",
                "role_ids": [str(member_role.role_id)],
            },
        )
        assert resp.status_code == 422
        assert "active invitation already exists" in resp.get_json()["message"]

    def test_create_invitation_422_user_already_member(
        self, client, db_session, enable_factory_create, admin_role, member_role
    ):
        """Should return 422 when trying to invite existing organization member"""
        # Create admin user in organization
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)

        # Create another user in the same organization
        existing_member, _, _ = create_user_in_org(
            db_session=db_session, organization=organization, role=member_role
        )

        # Try to invite the existing member
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": existing_member.email,
                "role_ids": [str(member_role.role_id)],
            },
        )
        assert resp.status_code == 422
        assert "already a member" in resp.get_json()["message"]

    def test_create_invitation_422_invalid_email_format(
        self, client, db_session, enable_factory_create, admin_role, member_role
    ):
        """Should return 422 when email format is invalid"""
        # Create admin user in organization
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)

        # Make request with invalid email
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": "not-an-email",
                "role_ids": [str(member_role.role_id)],
            },
        )
        assert resp.status_code == 422

    def test_create_invitation_422_empty_role_ids(
        self, client, db_session, enable_factory_create, admin_role
    ):
        """Should return 422 when role_ids list is empty"""
        # Create admin user in organization
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)

        # Make request with empty role_ids
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": "test@example.com",
                "role_ids": [],
            },
        )
        assert resp.status_code == 422

    def test_create_invitation_422_missing_required_fields(
        self, client, db_session, enable_factory_create, admin_role
    ):
        """Should return 422 when required fields are missing"""
        # Create admin user in organization
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)

        # Test missing invitee_email
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={"role_ids": [str(uuid4())]},
        )
        assert resp.status_code == 422

        # Test missing role_ids
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={"invitee_email": "test@example.com"},
        )
        assert resp.status_code == 422

    def test_create_invitation_400_malformed_json(
        self, client, db_session, enable_factory_create, admin_role
    ):
        """Should return 400 when JSON is malformed"""
        # Create admin user in organization
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)

        # Make request with malformed JSON
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token, "Content-Type": "application/json"},
            data='{"invitee_email": "test@example.com", "role_ids": [',  # Malformed JSON
        )
        assert resp.status_code == 400

    def test_create_invitation_email_case_insensitive(
        self, client, db_session, enable_factory_create, admin_role, member_role
    ):
        """Should handle email case insensitively"""
        # Create admin user in organization
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)

        # Create invitation with uppercase email
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": "TEST@EXAMPLE.COM",
                "role_ids": [str(member_role.role_id)],
            },
        )
        assert resp.status_code == 200

        # Verify email is stored in lowercase
        invitation = (
            db_session.query(OrganizationInvitation)
            .filter(OrganizationInvitation.invitee_email == "test@example.com")
            .first()
        )
        assert invitation is not None

        # Try to create another invitation with different case - should fail due to case-insensitive duplicate check
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": "test@example.com",
                "role_ids": [str(member_role.role_id)],
            },
        )
        assert resp.status_code == 422

    def test_create_invitation_expiration_date_set(
        self, client, db_session, enable_factory_create, admin_role, member_role
    ):
        """Should set expiration date 7 days in the future"""

        # Create admin user in organization
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)

        before_request = datetime.now(timezone.utc)

        # Make request
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": "expiry@example.com",
                "role_ids": [str(member_role.role_id)],
            },
        )

        after_request = datetime.now(timezone.utc)

        assert resp.status_code == 200

        # Verify expiration date is approximately 7 days from now
        invitation = (
            db_session.query(OrganizationInvitation)
            .filter(OrganizationInvitation.invitee_email == "expiry@example.com")
            .first()
        )

        expected_min_expiry = before_request + timedelta(days=7)
        expected_max_expiry = after_request + timedelta(days=7)

        assert expected_min_expiry <= invitation.expires_at <= expected_max_expiry

    def test_create_invitation_response_data_matches_database(
        self, client, db_session, enable_factory_create, admin_role, member_role
    ):
        """Should return response data that matches what's stored in database"""
        # Create admin user in organization
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)

        # Make request
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": "verify@example.com",
                "role_ids": [str(member_role.role_id)],
            },
        )

        assert resp.status_code == 200
        data = resp.get_json()["data"]

        # Get invitation from database
        invitation = (
            db_session.query(OrganizationInvitation)
            .filter(OrganizationInvitation.invitee_email == "verify@example.com")
            .first()
        )

        # Verify response matches database
        assert data["organization_invitation_id"] == str(invitation.organization_invitation_id)
        assert data["organization_id"] == str(invitation.organization_id)
        assert data["invitee_email"] == invitation.invitee_email
        assert data["status"] == invitation.status.value
        assert data["expires_at"] == invitation.expires_at.isoformat()
        assert data["created_at"] == invitation.created_at.isoformat()

        # Verify roles match
        db_roles = invitation.roles
        assert len(data["roles"]) == len(db_roles)
        assert data["roles"][0]["role_id"] == str(db_roles[0].role_id)
        assert data["roles"][0]["role_name"] == db_roles[0].role_name

    def test_create_invitation_sends_email_with_proper_content(
        self,
        client,
        db_session,
        enable_factory_create,
        admin_role,
        member_role,
        monkeypatch,
        ses_client,
        get_sent_emails,
        sent_email_tags,
    ):
        """Should send invitation email with proper content"""
        monkeypatch.setenv("FRONTEND_BASE_URL", "http://localhost:3000")
        _reset_email_config()  # Reset singleton to pick up new env vars

        # Create admin user in organization, with a name that needs HTML escaping
        admin_user, organization, token = create_user_in_org(
            db_session=db_session,
            role=admin_role,
            sam_gov_entity=SamGovEntityFactory.create(legal_business_name="Smith & Sons"),
        )

        # Make request
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": "newuser@example.com",
                "role_ids": [str(member_role.role_id)],
            },
        )

        assert resp.status_code == 200

        # Verify email was sent with correct content
        emails = get_sent_emails()
        assert len(emails) == 1

        sent_email = emails[0]
        assert sent_email.destinations["ToAddresses"] == ["newuser@example.com"]
        assert sent_email_tags[0].email_tags == {"email_type": EmailType.ORG_INVITATION}

        # Verify exact subject
        assert sent_email.subject == "You've been invited to join Smith & Sons in SimplerGrants"

        # Verify exact HTML content
        html_content = sent_email.body
        expected_html = """
<html>
<body>
<p>Hello,</p>

<p>You've been invited to join <strong>Smith &amp; Sons</strong> in SimplerGrants, we're glad you're here.</p>

<p>Here's how to get started:</p>
<ol>
<li>Go to <a href="http://localhost:3000/workspace" target="_blank">your Simpler.Grants.gov Dashboard</a> and sign in (top right) using your Login.gov email and password. If you don't have an account yet, you'll be guided to create one.</li>
<li>After signing in, a message will be waiting for you. Select "Accept" to join this organization. Once you accept, you'll have access to the organization roster, organization details, and more.</li>
<li>After you accept, your administrator will be automatically notified to set your application(s) access.</li>
</ol>

<p>Alternatively, you can "Reject" this invitation and not join this organization. This invitation expires in 7 days.</p>

<p>If you run into anything unexpected, you can always reach out to this organization's eBizPOC.</p>

<p>Welcome!</p>

<p>The SimplerGrants Team</p>

<p><a href="http://localhost:3000" target="_blank">http://localhost:3000</a></p>
</body>
</html>
"""
        assert html_content == expected_html

    def test_create_invitation_email_failure_does_not_block_creation(
        self, client, db_session, enable_factory_create, admin_role, member_role, ses_client
    ):
        """Should create invitation even if email sending fails"""
        # Create admin user in organization
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)

        # Mock send_email to raise an exception
        with patch(
            "src.services.organizations_v1.create_organization_invitation.send_email"
        ) as mock_send:
            mock_send.side_effect = Exception("Email service unavailable")

            # Make request
            resp = client.post(
                f"/v1/organizations/{organization.organization_id}/invitations",
                headers={"X-SGG-Token": token},
                json={
                    "invitee_email": "newuser@example.com",
                    "role_ids": [str(member_role.role_id)],
                },
            )

            # Invitation should still be created successfully
            assert resp.status_code == 200
            data = resp.get_json()["data"]
            assert data["invitee_email"] == "newuser@example.com"
            assert data["status"] == "pending"

            # Verify database record was created
            invitation = (
                db_session.query(OrganizationInvitation)
                .filter(OrganizationInvitation.invitee_email == "newuser@example.com")
                .filter(OrganizationInvitation.organization_id == organization.organization_id)
                .first()
            )
            assert invitation is not None

            # Verify send_email was called (and failed)
            assert mock_send.called

    def test_create_invitation_generates_trace_id_for_email(
        self,
        client,
        db_session,
        enable_factory_create,
        admin_role,
        member_role,
        caplog,
        ses_client,
        get_sent_emails,
    ):
        """Should generate a trace_id for SES and log it alongside the SES message id"""
        # Create admin user in organization
        admin_user, organization, token = create_user_in_org(db_session=db_session, role=admin_role)

        # Make request
        resp = client.post(
            f"/v1/organizations/{organization.organization_id}/invitations",
            headers={"X-SGG-Token": token},
            json={
                "invitee_email": "newuser@example.com",
                "role_ids": [str(member_role.role_id)],
            },
        )

        assert resp.status_code == 200

        emails = get_sent_emails()
        assert len(emails) == 1

        # Verify the trace_id appears in the logs and is a UUID
        sending_records = [r for r in caplog.records if "Sending invitation email" in r.message]
        assert len(sending_records) == 1

        ses_trace_id = sending_records[0].__dict__.get("ses_trace_id")
        assert UUID(ses_trace_id) is not None

        # The success log carries the same trace_id plus the message id SES returned
        sent_records = [
            r for r in caplog.records if "Invitation email sent successfully" in r.message
        ]
        assert len(sent_records) == 1
        assert sent_records[0].__dict__.get("ses_trace_id") == ses_trace_id
        assert sent_records[0].__dict__.get("ses_message_id") == emails[0].id
