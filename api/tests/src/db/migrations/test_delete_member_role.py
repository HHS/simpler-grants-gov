"""Tests for delete_member_role, run by the delete_member_role migration."""

import uuid
from unittest.mock import patch

import pytest
from sqlalchemy import select

from src.constants.lookup_constants import Privilege, RoleType
from src.constants.static_role_values import ORG_ADMIN_ID, ORG_COLLABORATOR_ID
from src.db.migrations.utils import (
    LEGACY_ORG_MEMBER_ROLE_ID,
    delete_member_role,
    migrate_members_to_collaborator,
)
from src.db.models.entity_models import LinkOrganizationInvitationToRole
from src.db.models.lookup.sync_lookup_values import _sync_roles
from src.db.models.user_models import LinkRolePrivilege, LinkRoleRoleType, Role
from tests.lib.organization_test_utils import create_legacy_member_role, create_org_user_with_roles
from tests.src.db.models.factories import (
    LinkOrganizationInvitationToRoleFactory,
    OrganizationFactory,
    OrganizationInvitationFactory,
)


@pytest.fixture(autouse=True)
def member_role(db_session, enable_factory_create):
    """The Member role with its privilege and role type links, after every user
    has been moved off it, which is the state this migration runs in.
    """
    member_role = create_legacy_member_role(db_session)
    db_session.merge(
        LinkRolePrivilege(role_id=member_role.role_id, privilege=Privilege.VIEW_ORG_MEMBERSHIP)
    )
    db_session.merge(LinkRoleRoleType(role_id=member_role.role_id, role_type=RoleType.ORGANIZATION))
    db_session.commit()

    # The db_session schema is shared across tests, so move any Member users or
    # pending invitations other tests left behind, as the earlier migration does
    with patch("src.db.migrations.utils.record_custom_event"):
        migrate_members_to_collaborator(
            db_session.connection(), system_user_id=uuid.uuid4(), revision_id="5ec60bfb1265"
        )
    db_session.commit()
    return member_role


def _run_migration(db_session):
    delete_member_role(db_session.connection())
    db_session.commit()
    db_session.expire_all()


def _member_role_exists(db_session) -> bool:
    return db_session.get(Role, LEGACY_ORG_MEMBER_ROLE_ID) is not None


def _count_links(db_session, model) -> int:
    return len(
        db_session.execute(select(model).where(model.role_id == LEGACY_ORG_MEMBER_ROLE_ID))
        .scalars()
        .all()
    )


def _invitation_role_ids(db_session, invitation) -> set:
    return set(
        db_session.execute(
            select(LinkOrganizationInvitationToRole.role_id).where(
                LinkOrganizationInvitationToRole.organization_invitation_id
                == invitation.organization_invitation_id
            )
        )
        .scalars()
        .all()
    )


def test_delete_member_role(db_session, member_role):
    accepted_invitation = OrganizationInvitationFactory.create(is_accepted=True)
    rejected_invitation = OrganizationInvitationFactory.create(is_rejected=True)
    accepted_admin_invitation = OrganizationInvitationFactory.create(is_accepted=True)
    for invitation in [accepted_invitation, rejected_invitation, accepted_admin_invitation]:
        LinkOrganizationInvitationToRoleFactory.create(
            organization_invitation=invitation, role=member_role
        )
    LinkOrganizationInvitationToRoleFactory.create(
        organization_invitation=accepted_admin_invitation,
        role=db_session.get(Role, ORG_ADMIN_ID),
    )
    collaborator = create_org_user_with_roles(
        db_session, OrganizationFactory.create(), [ORG_COLLABORATOR_ID]
    )
    db_session.commit()

    _run_migration(db_session)

    assert not _member_role_exists(db_session)
    assert _count_links(db_session, LinkRolePrivilege) == 0
    assert _count_links(db_session, LinkRoleRoleType) == 0
    assert _count_links(db_session, LinkOrganizationInvitationToRole) == 0
    # Answered invitations keep their history, pointing to Collaborator instead,
    # unless they already had Admin
    assert _invitation_role_ids(db_session, accepted_invitation) == {ORG_COLLABORATOR_ID}
    assert _invitation_role_ids(db_session, rejected_invitation) == {ORG_COLLABORATOR_ID}
    assert _invitation_role_ids(db_session, accepted_admin_invitation) == {ORG_ADMIN_ID}
    # Other roles and their assignments are untouched
    assert db_session.get(Role, ORG_COLLABORATOR_ID) is not None
    assert {role.role_id for role in collaborator.roles} == {ORG_COLLABORATOR_ID}


def test_delete_member_role_is_idempotent(db_session):
    _run_migration(db_session)
    _run_migration(db_session)

    assert not _member_role_exists(db_session)


def test_delete_member_role_is_not_recreated_by_role_sync(db_session):
    _run_migration(db_session)

    _sync_roles(db_session)
    db_session.commit()

    assert not _member_role_exists(db_session)


def test_delete_member_role_fails_while_a_user_holds_member(db_session):
    create_org_user_with_roles(
        db_session, OrganizationFactory.create(), [ORG_ADMIN_ID, LEGACY_ORG_MEMBER_ROLE_ID]
    )
    db_session.commit()

    with pytest.raises(Exception, match="organization_user_role"):
        _run_migration(db_session)
    db_session.rollback()

    assert _member_role_exists(db_session)


def test_delete_member_role_fails_while_a_pending_invitation_grants_member(db_session, member_role):
    pending_invitation = OrganizationInvitationFactory.create()
    LinkOrganizationInvitationToRoleFactory.create(
        organization_invitation=pending_invitation, role=member_role
    )
    db_session.commit()

    with pytest.raises(Exception, match="pending organization invitations"):
        _run_migration(db_session)
    db_session.rollback()

    assert _member_role_exists(db_session)
