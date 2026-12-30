"""Tests for the migrate_members_to_collaborator backfill run by the
migrate_members_to_collaborator_role migration.
"""

import uuid
from unittest.mock import patch

import pytest
from sqlalchemy import select

import src.db.models as db_models
from src.constants.lookup_constants import UserType
from src.constants.static_role_values import (
    MODIFY_APPLICATIONS_ID,
    ORG_ADMIN_ID,
    ORG_COLLABORATOR_ID,
    SUBMIT_APPLICATIONS_ID,
    VIEW_APPLICATIONS_ID,
)
from src.db.migrations.utils import (
    LEGACY_ORG_MEMBER_ROLE_ID,
    MEMBER_TO_COLLABORATOR_MIGRATION_EVENT,
    _ensure_user_type_lookup,
    migrate_members_to_collaborator,
)
from src.db.models.entity_models import OrganizationAudit
from src.db.models.lookup.lookup_registry import LookupRegistry
from src.db.models.lookup_models import LkUserType
from src.db.models.user_models import OrganizationUserRole, Role, User
from tests.lib import db_testing
from tests.lib.organization_test_utils import create_legacy_member_role, create_org_user_with_roles
from tests.src.db.models.factories import (
    LinkOrganizationInvitationToRoleFactory,
    OrganizationFactory,
    OrganizationInvitationFactory,
    OrganizationUserRoleFactory,
)

GRANULAR_ROLE_IDS = [VIEW_APPLICATIONS_ID, MODIFY_APPLICATIONS_ID, SUBMIT_APPLICATIONS_ID]
SYSTEM_USER_ID = uuid.uuid4()
REVISION_ID = "5ec60bfb1265"


@pytest.fixture(autouse=True)
def member_role(db_session):
    return create_legacy_member_role(db_session)


def _run_migration(db_session):
    with patch("src.db.migrations.utils.record_custom_event") as mock_record_custom_event:
        migrate_members_to_collaborator(
            db_session.connection(),
            system_user_id=SYSTEM_USER_ID,
            revision_id=REVISION_ID,
        )
    db_session.commit()
    db_session.expire_all()
    return mock_record_custom_event


def _role_ids(db_session, organization_user_id) -> set[uuid.UUID]:
    return set(
        db_session.execute(
            select(OrganizationUserRole.role_id).where(
                OrganizationUserRole.organization_user_id == organization_user_id
            )
        )
        .scalars()
        .all()
    )


def _existing_member_org_user_count(db_session) -> int:
    """The db_session fixture's schema is shared for the whole test session, so
    other tests may have already committed their own Member-role org_users by
    the time this runs - count them so users_migrated assertions reflect what
    the migration actually did, not an assumed-empty schema.
    """
    return len(
        db_session.execute(
            select(OrganizationUserRole.organization_user_id).where(
                OrganizationUserRole.role_id == LEGACY_ORG_MEMBER_ROLE_ID
            )
        )
        .scalars()
        .all()
    )


def test_migrate_members_to_collaborator(db_session, enable_factory_create):
    member = create_org_user_with_roles(
        db_session, OrganizationFactory.create(), [LEGACY_ORG_MEMBER_ROLE_ID]
    )
    # Not a Member - should be untouched
    admin = create_org_user_with_roles(db_session, OrganizationFactory.create(), [ORG_ADMIN_ID])
    db_session.commit()
    existing_member_count = _existing_member_org_user_count(db_session)

    mock_record_custom_event = _run_migration(db_session)

    assert _role_ids(db_session, member.organization_user_id) == {
        ORG_COLLABORATOR_ID,
        *GRANULAR_ROLE_IDS,
    }
    assert _role_ids(db_session, admin.organization_user_id) == {ORG_ADMIN_ID}

    system_user = db_session.get(User, SYSTEM_USER_ID)
    assert system_user is not None

    audit_events = (
        db_session.execute(
            select(OrganizationAudit).where(OrganizationAudit.target_user_id == member.user_id)
        )
        .scalars()
        .all()
    )
    assert len(audit_events) == 1
    assert audit_events[0].user_id == SYSTEM_USER_ID
    assert audit_events[0].organization_id == member.organization_id
    metadata = audit_events[0].audit_metadata
    assert metadata["scope"] == "organization"
    assert metadata["application_id"] is None
    assert metadata["source"] == "migration"
    assert metadata["revision_id"] == REVISION_ID
    change = metadata["changes"][0]
    assert change["field"] == "role_ids"
    assert change["removed"] == [
        {"id": str(LEGACY_ORG_MEMBER_ROLE_ID), "name": "Organization Member"}
    ]
    assert {role["id"] for role in change["added"]} == {
        str(ORG_COLLABORATOR_ID),
        *[str(role_id) for role_id in GRANULAR_ROLE_IDS],
    }

    mock_record_custom_event.assert_called_once_with(
        MEMBER_TO_COLLABORATOR_MIGRATION_EVENT, {"users_migrated": existing_member_count}
    )


def test_migrate_members_to_collaborator_skips_already_granted_roles(
    db_session, enable_factory_create
):
    member = create_org_user_with_roles(
        db_session, OrganizationFactory.create(), [LEGACY_ORG_MEMBER_ROLE_ID]
    )
    # Already has one of the granular roles - migration should not duplicate it
    OrganizationUserRoleFactory.create(
        organization_user=member, role=db_session.get(Role, VIEW_APPLICATIONS_ID)
    )
    db_session.commit()

    _run_migration(db_session)

    assert _role_ids(db_session, member.organization_user_id) == {
        ORG_COLLABORATOR_ID,
        *GRANULAR_ROLE_IDS,
    }

    # Audit metadata should reflect only what was actually added, not the
    # already-granted role the migration skipped re-inserting
    audit_event = (
        db_session.execute(
            select(OrganizationAudit).where(OrganizationAudit.target_user_id == member.user_id)
        )
        .scalars()
        .one()
    )
    added_role_ids = {role["id"] for role in audit_event.audit_metadata["changes"][0]["added"]}
    assert added_role_ids == {
        str(ORG_COLLABORATOR_ID),
        str(MODIFY_APPLICATIONS_ID),
        str(SUBMIT_APPLICATIONS_ID),
    }


def test_migrate_members_to_collaborator_admin_and_member_removes_member_only(
    db_session, enable_factory_create
):
    admin_member = create_org_user_with_roles(
        db_session, OrganizationFactory.create(), [ORG_ADMIN_ID, LEGACY_ORG_MEMBER_ROLE_ID]
    )
    db_session.commit()

    _run_migration(db_session)

    # Admin is already a base role - adding Collaborator next to it would leave
    # two base roles, so the migration only removes Member.
    assert _role_ids(db_session, admin_member.organization_user_id) == {ORG_ADMIN_ID}

    audit_event = (
        db_session.execute(
            select(OrganizationAudit).where(
                OrganizationAudit.target_user_id == admin_member.user_id
            )
        )
        .scalars()
        .one()
    )
    change = audit_event.audit_metadata["changes"][0]
    assert change["added"] == []
    assert change["removed"] == [
        {"id": str(LEGACY_ORG_MEMBER_ROLE_ID), "name": "Organization Member"}
    ]


def test_migrate_members_to_collaborator_nothing_to_migrate(db_session, enable_factory_create):
    existing_member_count = _existing_member_org_user_count(db_session)
    create_org_user_with_roles(db_session, OrganizationFactory.create(), [ORG_ADMIN_ID])
    db_session.commit()

    mock_record_custom_event = _run_migration(db_session)

    mock_record_custom_event.assert_called_once_with(
        MEMBER_TO_COLLABORATOR_MIGRATION_EVENT, {"users_migrated": existing_member_count}
    )


def test_migrate_members_to_collaborator_migrates_pending_invitations(
    db_session, enable_factory_create
):
    existing_member_count = _existing_member_org_user_count(db_session)
    member_role = db_session.get(Role, LEGACY_ORG_MEMBER_ROLE_ID)

    # This test creates no Member org_users, only a pending invitation
    pending_invitation = OrganizationInvitationFactory.create()
    LinkOrganizationInvitationToRoleFactory.create(
        organization_invitation=pending_invitation, role=member_role
    )

    # Already responded to - should be left untouched
    accepted_invitation = OrganizationInvitationFactory.create(is_accepted=True)
    LinkOrganizationInvitationToRoleFactory.create(
        organization_invitation=accepted_invitation, role=member_role
    )

    # Carries Admin alongside Member - only Member should be removed so the
    # invitation doesn't end up granting two base roles
    admin_member_invitation = OrganizationInvitationFactory.create()
    LinkOrganizationInvitationToRoleFactory.create(
        organization_invitation=admin_member_invitation, role=member_role
    )
    LinkOrganizationInvitationToRoleFactory.create(
        organization_invitation=admin_member_invitation, role=db_session.get(Role, ORG_ADMIN_ID)
    )
    db_session.commit()

    mock_record_custom_event = _run_migration(db_session)

    mock_record_custom_event.assert_called_once_with(
        MEMBER_TO_COLLABORATOR_MIGRATION_EVENT, {"users_migrated": existing_member_count}
    )
    assert {link.role_id for link in pending_invitation.linked_roles} == {ORG_COLLABORATOR_ID}
    assert {link.role_id for link in accepted_invitation.linked_roles} == {
        LEGACY_ORG_MEMBER_ROLE_ID
    }
    assert {link.role_id for link in admin_member_invitation.linked_roles} == {ORG_ADMIN_ID}


@pytest.fixture
def schema_no_lookup(monkeypatch):
    """An isolated schema with tables but no lookup values synced - mirrors a
    genuinely fresh database, where sync_lookup_values() hasn't run yet because
    it only runs after all Alembic migrations finish. The shared db_session
    fixture already has lk_user_type synced (and other Users referencing it),
    so that FK can't be exercised there.
    """
    with db_testing.create_isolated_db(
        monkeypatch, f"test_migration_{uuid.uuid4().int}_"
    ) as db_client:
        db_models.metadata.create_all(bind=db_client._engine)
        yield db_client


def test_ensure_user_type_lookup_provisions_missing_row(schema_no_lookup):
    """On a fresh database, lk_user_type is
    empty when this migration tries to create its system user, causing a
    ForeignKeyViolation. Confirms _ensure_user_type_lookup provisions the
    missing row instead.
    """
    internal_system_user_type_id = LookupRegistry.get_lookup_int_for_enum(
        LkUserType, UserType.INTERNAL_SYSTEM_USER
    )

    with schema_no_lookup.get_session() as db_session:
        assert db_session.query(LkUserType).count() == 0

        _ensure_user_type_lookup(db_session.connection())
        db_session.commit()

    with schema_no_lookup.get_session() as db_session:
        row = db_session.get(LkUserType, internal_system_user_type_id)
        assert row is not None
        assert row.description == UserType.INTERNAL_SYSTEM_USER


def test_migrate_members_to_collaborator_is_idempotent(db_session, enable_factory_create):
    member = create_org_user_with_roles(
        db_session, OrganizationFactory.create(), [LEGACY_ORG_MEMBER_ROLE_ID]
    )
    db_session.commit()

    _run_migration(db_session)
    _run_migration(db_session)

    assert _role_ids(db_session, member.organization_user_id) == {
        ORG_COLLABORATOR_ID,
        *GRANULAR_ROLE_IDS,
    }
    audit_events = (
        db_session.execute(
            select(OrganizationAudit).where(OrganizationAudit.target_user_id == member.user_id)
        )
        .scalars()
        .all()
    )
    # Second run finds no remaining Member links, so no second audit event is added
    assert len(audit_events) == 1
