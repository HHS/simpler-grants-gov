"""Tests for the migrate_members_to_collaborator backfill run by the
migrate_members_to_collaborator_role migration.
"""

import uuid
from unittest.mock import patch

from sqlalchemy import select

from src.constants.static_role_values import (
    MODIFY_APPLICATIONS_ID,
    ORG_ADMIN_ID,
    ORG_COLLABORATOR_ID,
    ORG_MEMBER_ID,
    SUBMIT_APPLICATIONS_ID,
    VIEW_APPLICATIONS_ID,
)
from src.db.migrations.utils import (
    MEMBER_TO_COLLABORATOR_MIGRATION_EVENT,
    migrate_members_to_collaborator,
)
from src.db.models.entity_models import OrganizationAudit
from src.db.models.user_models import OrganizationUserRole, Role, User
from tests.lib.organization_test_utils import create_org_user_with_roles
from tests.src.db.models.factories import OrganizationFactory, OrganizationUserRoleFactory

GRANULAR_ROLE_IDS = [VIEW_APPLICATIONS_ID, MODIFY_APPLICATIONS_ID, SUBMIT_APPLICATIONS_ID]
SYSTEM_USER_ID = uuid.uuid4()


def _run_migration(db_session):
    with patch("src.db.migrations.utils.record_custom_event") as mock_record_custom_event:
        migrate_members_to_collaborator(
            db_session.connection(),
            system_user_id=SYSTEM_USER_ID,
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


def test_migrate_members_to_collaborator(db_session, enable_factory_create):
    member = create_org_user_with_roles(db_session, OrganizationFactory.create(), [ORG_MEMBER_ID])
    # Not a Member - should be untouched
    admin = create_org_user_with_roles(db_session, OrganizationFactory.create(), [ORG_ADMIN_ID])
    db_session.commit()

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
    change = metadata["changes"][0]
    assert change["field"] == "role_ids"
    assert change["removed"] == [{"id": str(ORG_MEMBER_ID), "name": "Organization Member"}]
    assert {role["id"] for role in change["added"]} == {
        str(ORG_COLLABORATOR_ID),
        *[str(role_id) for role_id in GRANULAR_ROLE_IDS],
    }

    mock_record_custom_event.assert_called_once_with(
        MEMBER_TO_COLLABORATOR_MIGRATION_EVENT, {"migrated_count": 1}
    )


def test_migrate_members_to_collaborator_skips_already_granted_roles(
    db_session, enable_factory_create
):
    member = create_org_user_with_roles(db_session, OrganizationFactory.create(), [ORG_MEMBER_ID])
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


def test_migrate_members_to_collaborator_nothing_to_migrate(db_session, enable_factory_create):
    create_org_user_with_roles(db_session, OrganizationFactory.create(), [ORG_ADMIN_ID])
    db_session.commit()

    mock_record_custom_event = _run_migration(db_session)

    mock_record_custom_event.assert_called_once_with(
        MEMBER_TO_COLLABORATOR_MIGRATION_EVENT, {"migrated_count": 0}
    )


def test_migrate_members_to_collaborator_is_idempotent(db_session, enable_factory_create):
    member = create_org_user_with_roles(db_session, OrganizationFactory.create(), [ORG_MEMBER_ID])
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
