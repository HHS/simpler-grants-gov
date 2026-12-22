from unittest import mock
from uuid import uuid4

import pytest
from sqlalchemy import select

from src.auth.api_jwt_auth import create_jwt_for_user
from src.constants.lookup_constants import ApplicationAuditEvent, OrganizationAuditEvent
from src.constants.static_role_values import (
    APPLICATION_OWNER_ID,
    GRANULAR_APPLICATION_ROLE_IDS,
    MODIFY_APPLICATIONS_ID,
    ORG_ADMIN_ID,
    ORG_COLLABORATOR_ID,
    SUBMIT_APPLICATIONS_ID,
    VIEW_APPLICATIONS_ID,
)
from src.db.models.competition_models import ApplicationAudit
from src.db.models.user_models import ApplicationUser, OrganizationUserRole, Role
from tests.lib.organization_test_utils import (
    create_application_roles,
    create_org_user_with_roles,
    create_user_in_org,
)
from tests.src.db.models.factories import (
    ApplicationFactory,
    LinkExternalUserFactory,
    OrganizationFactory,
    UserProfileFactory,
)


def to_str(ids):
    return [str(value) for value in ids]


def get_application_roles(db_session, user_id):
    app_users = db_session.scalars(
        select(ApplicationUser).where(ApplicationUser.user_id == user_id)
    ).all()
    return {
        app_user.application_id: {role.role_id for role in app_user.roles} for app_user in app_users
    }


def get_application_audits(db_session, target_user_id):
    return {
        audit.application_id: audit
        for audit in db_session.scalars(
            select(ApplicationAudit).where(ApplicationAudit.target_user_id == target_user_id)
        )
    }


def named_roles(db_session, role_ids):
    return [
        {"id": str(role_id), "name": db_session.get(Role, role_id).role_name}
        for role_id in sorted(role_ids, key=str)
    ]


class TestUpdateUserOrganizationRoles:
    """Test PUT /v1/organizations/:organization_id/users/:user_id endpoint"""

    @pytest.fixture
    def admin(self, db_session, enable_factory_create, seed_form_registry):
        """An admin of a new organization, returned as (user, organization, token)"""
        return create_user_in_org(db_session=db_session, role=db_session.get(Role, ORG_ADMIN_ID))

    @pytest.fixture
    def record_custom_event(self):
        with mock.patch(
            "src.services.organizations_v1.organization_user_roles_audit.record_custom_event"
        ) as record_custom_event:
            yield record_custom_event

    def put_roles(self, client, token, organization, user_id, json, headers=None):
        return client.put(
            f"/v1/organizations/{organization.organization_id}/users/{user_id}",
            headers={"X-SGG-Token": token, **(headers or {})},
            json=json,
        )

    def test_update_user_organization_roles(self, client, db_session, admin):
        """Should replace the base role and return the user's roles"""
        request_user, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])
        email = LinkExternalUserFactory.create(user=org_user.user).email
        user_profile = UserProfileFactory.create(user=org_user.user)

        resp = self.put_roles(
            client, token, org, org_user.user_id, {"role_ids": [str(ORG_ADMIN_ID)]}
        )
        data = resp.get_json()["data"]

        assert resp.status_code == 200
        assert [role["role_id"] for role in data["roles"]] == [str(ORG_ADMIN_ID)]
        assert data["individual_application_roles"] == []
        assert data["is_external"] is False

        assert data["user"]["user_id"] == str(org_user.user_id)
        assert data["user"]["email"] == email
        assert data["user"]["profile"]["first_name"] == user_profile.first_name
        assert data["user"]["profile"]["middle_name"] == user_profile.middle_name
        assert data["user"]["profile"]["last_name"] == user_profile.last_name

        # Verify audit history recorded
        assert len(org.organization_audits) == 1
        assert org.organization_audits[0].user.user_id == request_user.user_id
        assert org.organization_audits[0].target_user_id == org_user.user_id
        assert (
            org.organization_audits[0].organization_audit_event
            == OrganizationAuditEvent.USER_UPDATED
        )

    def test_update_user_overwrites_existing_roles(self, client, db_session, admin):
        """Should replace organization-wide Collaborator access with a new base role"""
        _, org, token = admin
        org_user = create_org_user_with_roles(
            db_session, org, [ORG_COLLABORATOR_ID, *GRANULAR_APPLICATION_ROLE_IDS]
        )

        resp = self.put_roles(
            client, token, org, org_user.user_id, {"role_ids": [str(ORG_ADMIN_ID)]}
        )

        assert resp.status_code == 200
        assert [role["role_id"] for role in resp.get_json()["data"]["roles"]] == [str(ORG_ADMIN_ID)]
        db_session.refresh(org_user)
        assert {role.role_id for role in org_user.roles} == {ORG_ADMIN_ID}

    def test_update_user_organization_roles_collaborator_all_applications(
        self, client, db_session, admin
    ):
        """Should grant organization-wide access with granular roles in role_ids"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])
        role_ids = [ORG_COLLABORATOR_ID, *GRANULAR_APPLICATION_ROLE_IDS]

        resp = self.put_roles(client, token, org, org_user.user_id, {"role_ids": to_str(role_ids)})
        data = resp.get_json()["data"]

        assert resp.status_code == 200
        assert {role["role_id"] for role in data["roles"]} == set(to_str(role_ids))
        assert data["individual_application_roles"] == []
        db_session.refresh(org_user)
        assert {role.role_id for role in org_user.roles} == set(role_ids)

    def test_update_user_organization_roles_collaborator_selected_applications(
        self, client, db_session, admin
    ):
        """Should grant granular roles on the given applications"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])
        application_a = ApplicationFactory.create(organization=org)
        application_b = ApplicationFactory.create(organization=org)

        resp = self.put_roles(
            client,
            token,
            org,
            org_user.user_id,
            {
                "role_ids": [str(ORG_COLLABORATOR_ID)],
                "individual_application_roles": [
                    {
                        "application_id": str(application_a.application_id),
                        "role_ids": to_str(GRANULAR_APPLICATION_ROLE_IDS),
                    },
                    {
                        "application_id": str(application_b.application_id),
                        "role_ids": [str(VIEW_APPLICATIONS_ID)],
                    },
                ],
            },
        )
        data = resp.get_json()["data"]

        assert resp.status_code == 200
        assert [role["role_id"] for role in data["roles"]] == [str(ORG_COLLABORATOR_ID)]
        assert {
            application_role["application_id"]: {
                role["role_id"] for role in application_role["roles"]
            }
            for application_role in data["individual_application_roles"]
        } == {
            str(application_a.application_id): set(to_str(GRANULAR_APPLICATION_ROLE_IDS)),
            str(application_b.application_id): {str(VIEW_APPLICATIONS_ID)},
        }
        assert get_application_roles(db_session, org_user.user_id) == {
            application_a.application_id: set(GRANULAR_APPLICATION_ROLE_IDS),
            application_b.application_id: {VIEW_APPLICATIONS_ID},
        }

    def test_update_user_organization_roles_replaces_application_roles(
        self, client, db_session, admin
    ):
        """Should fully replace the user's granular roles on the organization's applications"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])
        removed_application = ApplicationFactory.create(organization=org)
        changed_application = ApplicationFactory.create(organization=org)
        create_application_roles(
            db_session, removed_application, org_user.user, [VIEW_APPLICATIONS_ID]
        )
        create_application_roles(
            db_session, changed_application, org_user.user, GRANULAR_APPLICATION_ROLE_IDS
        )

        resp = self.put_roles(
            client,
            token,
            org,
            org_user.user_id,
            {
                "role_ids": [str(ORG_COLLABORATOR_ID)],
                "individual_application_roles": [
                    {
                        "application_id": str(changed_application.application_id),
                        "role_ids": [str(SUBMIT_APPLICATIONS_ID)],
                    }
                ],
            },
        )

        assert resp.status_code == 200
        assert get_application_roles(db_session, org_user.user_id) == {
            changed_application.application_id: {SUBMIT_APPLICATIONS_ID}
        }

    def test_update_user_organization_roles_omitted_application_roles_clears_them(
        self, client, db_session, admin
    ):
        """Should clear per-application roles when moving to organization-wide access"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])
        application = ApplicationFactory.create(organization=org)
        create_application_roles(
            db_session, application, org_user.user, GRANULAR_APPLICATION_ROLE_IDS
        )

        resp = self.put_roles(
            client,
            token,
            org,
            org_user.user_id,
            {"role_ids": to_str([ORG_COLLABORATOR_ID, *GRANULAR_APPLICATION_ROLE_IDS])},
        )

        assert resp.status_code == 200
        assert resp.get_json()["data"]["individual_application_roles"] == []
        assert get_application_roles(db_session, org_user.user_id) == {}

    def test_update_user_organization_roles_keeps_other_application_roles(
        self, client, db_session, admin
    ):
        """Should not change non-granular roles or applications in other organizations"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])
        owned_application = ApplicationFactory.create(organization=org)
        other_org_application = ApplicationFactory.create(organization=OrganizationFactory.create())
        create_application_roles(
            db_session,
            owned_application,
            org_user.user,
            [APPLICATION_OWNER_ID, VIEW_APPLICATIONS_ID],
        )
        create_application_roles(
            db_session, other_org_application, org_user.user, [VIEW_APPLICATIONS_ID]
        )

        resp = self.put_roles(
            client, token, org, org_user.user_id, {"role_ids": [str(ORG_COLLABORATOR_ID)]}
        )

        assert resp.status_code == 200
        assert get_application_roles(db_session, org_user.user_id) == {
            owned_application.application_id: {APPLICATION_OWNER_ID},
            other_org_application.application_id: {VIEW_APPLICATIONS_ID},
        }

    @pytest.mark.parametrize("is_external", [True, False])
    def test_update_user_organization_roles_sets_is_external(
        self, client, db_session, admin, is_external
    ):
        """Should set the External label"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])
        org_user.is_external = not is_external
        db_session.commit()

        resp = self.put_roles(
            client,
            token,
            org,
            org_user.user_id,
            {"role_ids": [str(ORG_COLLABORATOR_ID)], "is_external": is_external},
        )

        assert resp.status_code == 200
        assert resp.get_json()["data"]["is_external"] is is_external
        db_session.refresh(org_user)
        assert org_user.is_external is is_external

    @pytest.mark.parametrize("extra_json", [{}, {"is_external": None}])
    def test_update_user_organization_roles_keeps_is_external(
        self, client, db_session, admin, extra_json
    ):
        """Should leave the External label unchanged when it's null or omitted"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])
        org_user.is_external = True
        db_session.commit()

        resp = self.put_roles(
            client,
            token,
            org,
            org_user.user_id,
            {"role_ids": [str(ORG_COLLABORATOR_ID)], **extra_json},
        )

        assert resp.status_code == 200
        assert resp.get_json()["data"]["is_external"] is True
        db_session.refresh(org_user)
        assert org_user.is_external is True

    def test_update_user_organization_roles_404_organization(
        self, client, db_session, user, enable_factory_create
    ):
        """Should return 404 when organization does not exist."""
        token, _ = create_jwt_for_user(user, db_session)
        db_session.commit()

        resp = client.put(
            f"/v1/organizations/{uuid4()}/users/{user.user_id}",
            headers={"X-SGG-Token": token},
            json={"role_ids": [str(ORG_ADMIN_ID)]},
        )
        assert resp.status_code == 404

    def test_update_user_organization_roles_404_target_user(self, client, admin):
        """Should return 404 if target user is not part of the organization."""
        _, org, token = admin

        resp = self.put_roles(client, token, org, uuid4(), {"role_ids": [str(ORG_ADMIN_ID)]})
        assert resp.status_code == 404

    def test_update_user_organization_roles_403_no_access(
        self, client, db_session, enable_factory_create
    ):
        """Should return 403 if acting user lacks privileges to manage members."""
        _, org, token = create_user_in_org(
            db_session=db_session, role=db_session.get(Role, ORG_COLLABORATOR_ID)
        )
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])

        resp = self.put_roles(
            client, token, org, org_user.user_id, {"role_ids": [str(ORG_ADMIN_ID)]}
        )
        assert resp.status_code == 403

    def test_update_user_organization_roles_existing_roles(self, client, db_session, admin):
        """Should not update if it is the same exact set of roles as the existing roles."""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])
        org_user_role = org_user.organization_user_roles[0]

        resp = self.put_roles(
            client, token, org, org_user.user_id, {"role_ids": [str(ORG_COLLABORATOR_ID)]}
        )
        assert resp.status_code == 200
        assert len(resp.get_json()["data"]["roles"]) == 1

        db_user_role = (
            db_session.query(OrganizationUserRole)
            .filter(OrganizationUserRole.organization_user_id == org_user.organization_user_id)
            .one()
        )
        assert db_user_role.created_at == org_user_role.created_at

        # Verify audit history not recorded
        assert len(org.organization_audits) == 0

    def test_update_user_organization_roles_404_missing_role_ids(self, client, db_session, admin):
        """Should raise error if any of the role_ids can't be assigned in the organization."""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])

        resp = self.put_roles(
            client,
            token,
            org,
            org_user.user_id,
            {"role_ids": [str(ORG_COLLABORATOR_ID), str(uuid4())]},
        )

        assert resp.status_code == 404

    @pytest.mark.parametrize(
        "role_ids",
        [
            [VIEW_APPLICATIONS_ID],
            [ORG_ADMIN_ID, ORG_COLLABORATOR_ID],
            [ORG_ADMIN_ID, ORG_COLLABORATOR_ID, *GRANULAR_APPLICATION_ROLE_IDS],
        ],
    )
    def test_update_user_organization_roles_422_base_roles(
        self, client, db_session, admin, role_ids
    ):
        """Should require exactly one base role"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])

        resp = self.put_roles(client, token, org, org_user.user_id, {"role_ids": to_str(role_ids)})

        assert resp.status_code == 422
        assert resp.get_json()["message"] == "Exactly one base role must be provided"

    @pytest.mark.parametrize(
        "json",
        [
            {},
            {"role_ids": []},
            {
                "role_ids": [str(ORG_COLLABORATOR_ID)],
                "individual_application_roles": [{"application_id": str(uuid4()), "role_ids": []}],
            },
        ],
    )
    def test_update_user_organization_roles_422_invalid_request(
        self, client, db_session, admin, json
    ):
        """Should reject a request with missing or empty role IDs"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])

        resp = self.put_roles(client, token, org, org_user.user_id, json)

        assert resp.status_code == 422

    def test_update_user_organization_roles_422_role_in_both_scopes(
        self, client, db_session, admin
    ):
        """Should reject a granular role granted organization-wide and per application"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])
        application = ApplicationFactory.create(organization=org)

        resp = self.put_roles(
            client,
            token,
            org,
            org_user.user_id,
            {
                "role_ids": to_str([ORG_COLLABORATOR_ID, VIEW_APPLICATIONS_ID]),
                "individual_application_roles": [
                    {
                        "application_id": str(application.application_id),
                        "role_ids": to_str([VIEW_APPLICATIONS_ID, MODIFY_APPLICATIONS_ID]),
                    }
                ],
            },
        )

        assert resp.status_code == 422
        assert (
            resp.get_json()["message"]
            == "A granular role can't be granted both organization-wide and per application"
        )
        assert get_application_roles(db_session, org_user.user_id) == {}

    @pytest.mark.parametrize("role_id", [ORG_ADMIN_ID, APPLICATION_OWNER_ID])
    def test_update_user_organization_roles_422_non_granular_application_role(
        self, client, db_session, admin, role_id
    ):
        """Should only allow granular roles per application"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])
        application = ApplicationFactory.create(organization=org)

        resp = self.put_roles(
            client,
            token,
            org,
            org_user.user_id,
            {
                "role_ids": [str(ORG_COLLABORATOR_ID)],
                "individual_application_roles": [
                    {"application_id": str(application.application_id), "role_ids": [str(role_id)]}
                ],
            },
        )

        assert resp.status_code == 422
        assert resp.get_json()["message"] == "Application roles must be granular application roles"

    def test_update_user_organization_roles_422_duplicate_application(
        self, client, db_session, admin
    ):
        """Should reject an application listed more than once"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])
        application = ApplicationFactory.create(organization=org)
        application_role = {
            "application_id": str(application.application_id),
            "role_ids": [str(VIEW_APPLICATIONS_ID)],
        }

        resp = self.put_roles(
            client,
            token,
            org,
            org_user.user_id,
            {
                "role_ids": [str(ORG_COLLABORATOR_ID)],
                "individual_application_roles": [application_role, application_role],
            },
        )

        assert resp.status_code == 422

    @pytest.mark.parametrize("application_in_other_org", [True, False])
    def test_update_user_organization_roles_404_application_not_in_organization(
        self, client, db_session, admin, application_in_other_org
    ):
        """Should return 404 for an application outside the organization or an unknown one"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])
        application_id = (
            ApplicationFactory.create(organization=OrganizationFactory.create()).application_id
            if application_in_other_org
            else uuid4()
        )

        resp = self.put_roles(
            client,
            token,
            org,
            org_user.user_id,
            {
                "role_ids": [str(ORG_COLLABORATOR_ID)],
                "individual_application_roles": [
                    {"application_id": str(application_id), "role_ids": [str(VIEW_APPLICATIONS_ID)]}
                ],
            },
        )

        assert resp.status_code == 404
        assert get_application_roles(db_session, org_user.user_id) == {}

    def test_update_user_organization_roles_403_demote_last_admin(self, client, db_session, admin):
        """Should block demoting the organization's last admin"""
        request_user, org, token = admin

        resp = self.put_roles(
            client,
            token,
            org,
            request_user.user_id,
            {"role_ids": to_str([ORG_COLLABORATOR_ID, *GRANULAR_APPLICATION_ROLE_IDS])},
        )

        assert resp.status_code == 403
        assert (
            resp.get_json()["message"] == "Cannot demote the last administrator of the organization"
        )
        db_session.refresh(request_user.organization_users[0])
        assert {role.role_id for role in request_user.organization_users[0].roles} == {ORG_ADMIN_ID}

    def test_update_user_organization_roles_demote_admin_when_not_last(
        self, client, db_session, admin
    ):
        """Should allow demoting an admin when the organization has another admin"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_ADMIN_ID])

        resp = self.put_roles(
            client, token, org, org_user.user_id, {"role_ids": [str(ORG_COLLABORATOR_ID)]}
        )

        assert resp.status_code == 200
        assert [role["role_id"] for role in resp.get_json()["data"]["roles"]] == [
            str(ORG_COLLABORATOR_ID)
        ]

    def test_update_user_organization_roles_audits_organization_role_change(
        self, client, db_session, admin, record_custom_event
    ):
        """Should write USER_UPDATED with the added and removed organization roles"""
        request_user, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_ADMIN_ID])

        resp = self.put_roles(
            client,
            token,
            org,
            org_user.user_id,
            {"role_ids": [str(ORG_COLLABORATOR_ID)]},
            headers={"X-Correlation-Id": "browser-correlation-id"},
        )

        assert resp.status_code == 200
        db_session.refresh(org)
        record_custom_event.assert_called_once()
        event_type, params = record_custom_event.call_args.args
        [audit] = org.organization_audits
        assert audit.organization_audit_event == OrganizationAuditEvent.USER_UPDATED
        assert audit.audit_metadata == {
            "scope": "organization",
            "application_id": None,
            "changes": [
                {
                    "field": "role_ids",
                    "added": named_roles(db_session, [ORG_COLLABORATOR_ID]),
                    "removed": named_roles(db_session, [ORG_ADMIN_ID]),
                }
            ],
            "source": "api",
            "revision_id": None,
            "request_id": params["request_id"],
        }
        assert event_type == "permission_update"
        assert params == {
            "organization_id": str(org.organization_id),
            "application_id": None,
            "target_user_id": str(org_user.user_id),
            "acting_user_id": str(request_user.user_id),
            "scope": "organization",
            "field": "role_ids",
            "roles_added": str(ORG_COLLABORATOR_ID),
            "roles_removed": str(ORG_ADMIN_ID),
            "roles_added_names": "Collaborator",
            "roles_removed_names": "Admin",
            "previous_value": None,
            "new_value": None,
            "result": "success",
            "request_id": params["request_id"],
            "correlation_id": "browser-correlation-id",
        }
        assert params["request_id"] is not None

    def test_update_user_organization_roles_event_lists_every_changed_role(
        self, client, db_session, admin, record_custom_event
    ):
        """Every role that changes is listed, including the granular roles sent with Collaborator"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_ADMIN_ID])
        collaborator_role_ids = [ORG_COLLABORATOR_ID, *GRANULAR_APPLICATION_ROLE_IDS]
        expected_ids = ",".join(sorted(to_str(collaborator_role_ids)))
        expected_names = ",".join(
            role["name"] for role in named_roles(db_session, collaborator_role_ids)
        )

        to_collaborator = self.put_roles(
            client, token, org, org_user.user_id, {"role_ids": to_str(collaborator_role_ids)}
        )
        to_admin = self.put_roles(
            client, token, org, org_user.user_id, {"role_ids": [str(ORG_ADMIN_ID)]}
        )

        assert to_collaborator.status_code == 200
        assert to_admin.status_code == 200
        [(_, collaborator_event), (_, admin_event)] = [
            call.args for call in record_custom_event.call_args_list
        ]
        assert collaborator_event["roles_added"] == expected_ids
        assert collaborator_event["roles_added_names"] == expected_names
        assert collaborator_event["roles_removed_names"] == "Admin"
        assert admin_event["roles_added_names"] == "Admin"
        assert admin_event["roles_removed"] == expected_ids
        assert admin_event["roles_removed_names"] == expected_names

    def test_update_user_organization_roles_event_without_correlation_id(
        self, client, db_session, admin, record_custom_event
    ):
        """Direct API calls without the frontend header send no correlation_id"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_ADMIN_ID])

        resp = self.put_roles(
            client, token, org, org_user.user_id, {"role_ids": [str(ORG_COLLABORATOR_ID)]}
        )

        assert resp.status_code == 200
        assert record_custom_event.call_args.args[1]["correlation_id"] is None

    def test_update_user_organization_roles_audits_is_external_change(
        self, client, db_session, admin, record_custom_event
    ):
        """Should write USER_EXTERNAL_STATUS_UPDATED with the previous and new value"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])

        resp = self.put_roles(
            client,
            token,
            org,
            org_user.user_id,
            {"role_ids": [str(ORG_COLLABORATOR_ID)], "is_external": True},
        )

        assert resp.status_code == 200
        db_session.refresh(org)
        [audit] = org.organization_audits
        assert audit.organization_audit_event == OrganizationAuditEvent.USER_EXTERNAL_STATUS_UPDATED
        assert audit.target_user_id == org_user.user_id
        assert audit.audit_metadata == {
            "scope": "organization",
            "application_id": None,
            "changes": [{"field": "is_external", "previous": False, "new": True}],
            "source": "api",
            "revision_id": None,
            "request_id": record_custom_event.call_args.args[1]["request_id"],
        }
        record_custom_event.assert_called_once()
        params = record_custom_event.call_args.args[1]
        assert params["field"] == "is_external"
        assert params["previous_value"] is False
        assert params["new_value"] is True

    @pytest.mark.parametrize("is_external", [False, None])
    def test_update_user_organization_roles_no_audit_when_is_external_unchanged(
        self, client, db_session, admin, record_custom_event, is_external
    ):
        """Should not audit is_external when it's the same value or null"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])

        resp = self.put_roles(
            client,
            token,
            org,
            org_user.user_id,
            {"role_ids": [str(ORG_COLLABORATOR_ID)], "is_external": is_external},
        )

        assert resp.status_code == 200
        db_session.refresh(org)
        assert org.organization_audits == []
        record_custom_event.assert_not_called()

    @pytest.mark.parametrize("base_role_id", [ORG_COLLABORATOR_ID, ORG_ADMIN_ID])
    def test_update_user_organization_roles_audits_application_role_changes(
        self, client, db_session, admin, record_custom_event, base_role_id
    ):
        """Should audit each application whose roles changed, for any base role"""
        request_user, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [base_role_id])
        changed_application = ApplicationFactory.create(organization=org)
        removed_application = ApplicationFactory.create(organization=org)
        unchanged_application = ApplicationFactory.create(organization=org)
        added_application = ApplicationFactory.create(organization=org)
        create_application_roles(
            db_session, changed_application, org_user.user, [VIEW_APPLICATIONS_ID]
        )
        create_application_roles(
            db_session, removed_application, org_user.user, [VIEW_APPLICATIONS_ID]
        )
        create_application_roles(
            db_session, unchanged_application, org_user.user, [VIEW_APPLICATIONS_ID]
        )

        resp = self.put_roles(
            client,
            token,
            org,
            org_user.user_id,
            {
                "role_ids": [str(base_role_id)],
                "individual_application_roles": [
                    {
                        "application_id": str(changed_application.application_id),
                        "role_ids": to_str([VIEW_APPLICATIONS_ID, SUBMIT_APPLICATIONS_ID]),
                    },
                    {
                        "application_id": str(unchanged_application.application_id),
                        "role_ids": [str(VIEW_APPLICATIONS_ID)],
                    },
                    {
                        "application_id": str(added_application.application_id),
                        "role_ids": [str(MODIFY_APPLICATIONS_ID)],
                    },
                ],
            },
        )

        assert resp.status_code == 200
        audits = get_application_audits(db_session, org_user.user_id)
        assert audits.keys() == {
            changed_application.application_id,
            removed_application.application_id,
            added_application.application_id,
        }

        changed = audits[changed_application.application_id]
        assert changed.application_audit_event == ApplicationAuditEvent.USER_UPDATED
        assert changed.user_id == request_user.user_id
        assert changed.audit_metadata == {
            "scope": "application",
            "application_id": str(changed_application.application_id),
            "changes": [
                {
                    "field": "role_ids",
                    "added": named_roles(db_session, [SUBMIT_APPLICATIONS_ID]),
                    "removed": [],
                }
            ],
            "source": "api",
            "revision_id": None,
            "request_id": record_custom_event.call_args.args[1]["request_id"],
        }

        removed = audits[removed_application.application_id]
        assert removed.application_audit_event == ApplicationAuditEvent.USER_REMOVED
        assert removed.audit_metadata["changes"][0]["removed"] == named_roles(
            db_session, [VIEW_APPLICATIONS_ID]
        )

        added = audits[added_application.application_id]
        assert added.application_audit_event == ApplicationAuditEvent.USER_UPDATED
        assert added.audit_metadata["changes"][0]["added"] == named_roles(
            db_session, [MODIFY_APPLICATIONS_ID]
        )

        # one custom event per changed application, none for the organization roles
        assert {call.args[1]["application_id"] for call in record_custom_event.call_args_list} == {
            str(changed_application.application_id),
            str(removed_application.application_id),
            str(added_application.application_id),
        }
        assert {call.args[1]["scope"] for call in record_custom_event.call_args_list} == {
            "application"
        }
        # role names are sent next to the IDs so the dashboard can show them
        assert {
            call.args[1]["application_id"]: (
                call.args[1]["roles_added_names"],
                call.args[1]["roles_removed_names"],
            )
            for call in record_custom_event.call_args_list
        } == {
            str(changed_application.application_id): ("Submit Applications", ""),
            str(removed_application.application_id): ("", "View Applications"),
            str(added_application.application_id): ("Modify Applications", ""),
        }

    def test_update_user_organization_roles_no_audit_when_nothing_changed(
        self, client, db_session, admin, record_custom_event
    ):
        """Should not write any audit or custom event when nothing changed"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_COLLABORATOR_ID])
        org_user.is_external = True
        application = ApplicationFactory.create(organization=org)
        create_application_roles(db_session, application, org_user.user, [VIEW_APPLICATIONS_ID])
        db_session.commit()

        resp = self.put_roles(
            client,
            token,
            org,
            org_user.user_id,
            {
                "role_ids": [str(ORG_COLLABORATOR_ID)],
                "individual_application_roles": [
                    {
                        "application_id": str(application.application_id),
                        "role_ids": [str(VIEW_APPLICATIONS_ID)],
                    }
                ],
                "is_external": True,
            },
        )

        assert resp.status_code == 200
        db_session.refresh(org)
        assert org.organization_audits == []
        assert get_application_audits(db_session, org_user.user_id) == {}
        record_custom_event.assert_not_called()

    def test_update_user_organization_roles_audits_every_change_in_one_request(
        self, client, db_session, admin, record_custom_event
    ):
        """Should write one audit row and one custom event per kind of change"""
        _, org, token = admin
        org_user = create_org_user_with_roles(db_session, org, [ORG_ADMIN_ID])
        application = ApplicationFactory.create(organization=org)

        resp = self.put_roles(
            client,
            token,
            org,
            org_user.user_id,
            {
                "role_ids": [str(ORG_COLLABORATOR_ID)],
                "individual_application_roles": [
                    {
                        "application_id": str(application.application_id),
                        "role_ids": [str(VIEW_APPLICATIONS_ID)],
                    }
                ],
                "is_external": True,
            },
        )

        assert resp.status_code == 200
        db_session.refresh(org)
        assert {audit.organization_audit_event for audit in org.organization_audits} == {
            OrganizationAuditEvent.USER_UPDATED,
            OrganizationAuditEvent.USER_EXTERNAL_STATUS_UPDATED,
        }
        application_audits = get_application_audits(db_session, org_user.user_id)
        assert application_audits.keys() == {application.application_id}
        assert sorted(
            (call.args[1]["scope"], call.args[1]["field"])
            for call in record_custom_event.call_args_list
        ) == [
            ("application", "role_ids"),
            ("organization", "is_external"),
            ("organization", "role_ids"),
        ]
        # every audit row and custom event from this request shares one request id
        request_ids = {
            audit.audit_metadata["request_id"]
            for audit in [*org.organization_audits, *application_audits.values()]
        } | {call.args[1]["request_id"] for call in record_custom_event.call_args_list}
        assert len(request_ids) == 1
        assert None not in request_ids
