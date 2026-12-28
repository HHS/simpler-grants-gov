import logging
import uuid
from collections import defaultdict
from collections.abc import Sequence
from typing import Protocol

import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

from src.adapters.newrelic.events import record_custom_event
from src.constants.lookup_constants import OrganizationAuditEvent, UserType
from src.constants.schema import Schemas
from src.constants.static_role_values import (
    GRANULAR_APPLICATION_ROLE_IDS,
    ORG_ADMIN_ID,
    ORG_COLLABORATOR_ID,
)
from src.db.migrations.constants import opportunity_search_index_queue_trigger_function
from src.db.models.lookup.lookup_registry import LookupRegistry
from src.db.models.lookup_models import LkOrganizationAuditEvent, LkUserType
from src.services.organizations_v1.organization_audit import build_role_change_metadata
from src.util.api_key_gen import hash_api_key_id

logger = logging.getLogger(__name__)

# Defined here rather than importing UserApiKey so the migration that uses it
# keeps working once key_id is removed from the model. Needs to be a full Table
# (not sa.table) for the schema translate map to apply to it.
_user_api_key_table = sa.Table(
    "user_api_key",
    sa.MetaData(),
    sa.Column("api_key_id", sa.UUID(), primary_key=True),
    sa.Column("key_id", sa.Text()),
    sa.Column("key_id_hash", sa.Text()),
    schema=Schemas.API,
)

# Same reasoning as _user_api_key_table, keeps the migration independent of the model
_opportunity_assistance_listing_table = sa.Table(
    "opportunity_assistance_listing",
    sa.MetaData(),
    sa.Column("opportunity_assistance_listing_id", sa.UUID(), primary_key=True),
    sa.Column("program_title", sa.Text()),
    sa.Column("updated_at", sa.TIMESTAMP(timezone=True)),
    schema=Schemas.API,
)


class OpExecutable(Protocol):
    def execute(self, statement: str) -> None: ...


def setup_opportunity_search_index_queue_trigger_function(
    op: OpExecutable, tables: list[str]
) -> None:
    # Setup the opportunity search index queue trigger function
    op.execute(opportunity_search_index_queue_trigger_function)

    # Create triggers for each table
    for table in tables:
        op.execute(f"""
            CREATE OR REPLACE TRIGGER {table}_queue_trigger
            AFTER INSERT OR UPDATE OR DELETE ON api.{table}
            FOR EACH ROW EXECUTE FUNCTION api.update_opportunity_search_queue();
        """)


def remove_opportunity_search_index_queue_trigger_function(
    op: OpExecutable, tables: list[str]
) -> None:
    # Drop triggers
    for table in tables:
        op.execute(f"DROP TRIGGER IF EXISTS {table}_queue_trigger ON api.{table};")

    # Drop the trigger function
    op.execute("DROP FUNCTION IF EXISTS api.update_opportunity_search_queue();")


def backfill_user_api_key_hashes(connection: sa.Connection, pepper: str) -> None:
    """Set key_id_hash on every user_api_key row that doesn't have one yet.

    Hashes in Python with the same function the application uses so the stored
    values match what the auth lookup computes. Raises if any row is still
    missing a hash afterwards so the migration rolls back before the column
    is made NOT NULL.
    """
    rows = connection.execute(
        sa.select(_user_api_key_table.c.api_key_id, _user_api_key_table.c.key_id).where(
            _user_api_key_table.c.key_id_hash.is_(None)
        )
    ).all()

    if rows:
        connection.execute(
            sa.update(_user_api_key_table)
            .where(_user_api_key_table.c.api_key_id == sa.bindparam("b_api_key_id"))
            .values(key_id_hash=sa.bindparam("b_key_id_hash")),
            [
                {
                    "b_api_key_id": row.api_key_id,
                    "b_key_id_hash": hash_api_key_id(row.key_id, pepper),
                }
                for row in rows
            ],
        )

    logger.info("Backfilled user API key hashes", extra={"backfilled_count": len(rows)})

    remaining_count = connection.execute(
        sa.select(sa.func.count())
        .select_from(_user_api_key_table)
        .where(_user_api_key_table.c.key_id_hash.is_(None))
    ).scalar_one()

    if remaining_count > 0:
        raise Exception(
            f"{remaining_count} user_api_key rows still have no key_id_hash after the backfill"
        )


def remove_replacement_characters_from_program_titles_statement() -> sa.Update:
    """Build an UPDATE that strips U+FFFD from opportunity_assistance_listing.program_title.

    Mirrors src.util.string_utils.remove_replacement_characters in SQL so it can
    run as a single statement. Updating the rows fires the search queue trigger,
    so the affected opportunities get re-indexed.
    """
    table = _opportunity_assistance_listing_table
    replacement_character = sa.func.chr(0xFFFD)

    cleaned_title = sa.func.nullif(
        sa.func.btrim(
            sa.func.regexp_replace(
                sa.func.replace(table.c.program_title, replacement_character, ""),
                " {2,}",
                " ",
                "g",
            )
        ),
        "",
    )

    return (
        sa.update(table)
        .where(sa.func.strpos(table.c.program_title, replacement_character) > 0)
        .values(program_title=cleaned_title, updated_at=sa.func.now())
    )


MEMBER_TO_COLLABORATOR_MIGRATION_EVENT = "member_to_collaborator_migration"

# The retired Organization Member role. Kept here rather than in
# static_role_values.py, which no longer defines it, so the migrations that
# move users off it and then delete it keep working on a fresh database.
LEGACY_ORG_MEMBER_ROLE_ID = uuid.UUID("336a530f-a356-4fbd-85ef-bc0ce18f89c8")

# Local table definitions for migrate_members_to_collaborator, for the same reason
# as _user_api_key_table: a migration that queries the live ORM models selects
# every column the model maps, so a later migration adding a column to one of
# these tables would make db-migrate fail at that revision with UndefinedColumn.
# Each table lists only the columns this migration touches.
_lk_user_type_table = sa.Table(
    "lk_user_type",
    sa.MetaData(),
    sa.Column("user_type_id", sa.Integer(), primary_key=True),
    sa.Column("description", sa.Text()),
    schema=Schemas.API,
)

_user_table = sa.Table(
    "user",
    sa.MetaData(),
    sa.Column("user_id", sa.UUID(), primary_key=True),
    sa.Column("user_type_id", sa.Integer()),
    schema=Schemas.API,
)

_organization_user_table = sa.Table(
    "organization_user",
    sa.MetaData(),
    sa.Column("organization_user_id", sa.UUID(), primary_key=True),
    sa.Column("organization_id", sa.UUID()),
    sa.Column("user_id", sa.UUID()),
    schema=Schemas.API,
)

_organization_user_role_table = sa.Table(
    "organization_user_role",
    sa.MetaData(),
    sa.Column("organization_user_id", sa.UUID(), primary_key=True),
    sa.Column("role_id", sa.UUID(), primary_key=True),
    schema=Schemas.API,
)

_role_table = sa.Table(
    "role",
    sa.MetaData(),
    sa.Column("role_id", sa.UUID(), primary_key=True),
    sa.Column("role_name", sa.Text()),
    schema=Schemas.API,
)

_organization_invitation_table = sa.Table(
    "organization_invitation",
    sa.MetaData(),
    sa.Column("organization_invitation_id", sa.UUID(), primary_key=True),
    sa.Column("accepted_at", sa.TIMESTAMP(timezone=True)),
    sa.Column("rejected_at", sa.TIMESTAMP(timezone=True)),
    schema=Schemas.API,
)

_link_organization_invitation_to_role_table = sa.Table(
    "link_organization_invitation_to_role",
    sa.MetaData(),
    sa.Column("organization_invitation_id", sa.UUID(), primary_key=True),
    sa.Column("role_id", sa.UUID(), primary_key=True),
    schema=Schemas.API,
)

_organization_audit_table = sa.Table(
    "organization_audit",
    sa.MetaData(),
    sa.Column("organization_audit_id", sa.UUID(), primary_key=True),
    sa.Column("user_id", sa.UUID()),
    sa.Column("organization_id", sa.UUID()),
    sa.Column("organization_audit_event_id", sa.Integer()),
    sa.Column("target_user_id", sa.UUID()),
    sa.Column("audit_metadata", JSONB()),
    schema=Schemas.API,
)


def migrate_members_to_collaborator(
    connection: sa.Connection,
    *,
    system_user_id: uuid.UUID,
    revision_id: str,
) -> None:
    """One-time backfill: swap every org user holding the legacy Member role to
    Collaborator plus the granular application-role bundle, organization-wide.
    Users who also hold Admin just lose Member - adding Collaborator next to
    Admin would leave two base roles, which validate_organization_roles forbids.

    Provisions a dedicated system user (idempotent) to act as the audit actor on
    the organization_audit rows this writes, since there's no real user behind an
    automated backfill. The audit rows carry the same metadata shape as ordinary
    API-driven role changes (via build_role_change_metadata). Safe to re-run:
    every step only acts on rows not already migrated.

    revision_id is the Alembic revision running this migration, stamped onto the
    audit_metadata of every row it writes so they can be queried/reconciled
    separately from ordinary API-driven role changes.
    """
    member_role_id = LEGACY_ORG_MEMBER_ROLE_ID

    _ensure_system_user(connection, system_user_id)

    # Independent of org_users below - a pending invitation has no org_users
    # row yet, so it'd otherwise be skipped by the early return.
    _migrate_pending_invitation_roles(connection, member_role_id)

    org_user_table = _organization_user_table
    link_table = _organization_user_role_table

    member_org_users = connection.execute(
        sa.select(
            org_user_table.c.organization_user_id,
            org_user_table.c.organization_id,
            org_user_table.c.user_id,
        )
        .join(
            link_table,
            link_table.c.organization_user_id == org_user_table.c.organization_user_id,
        )
        .where(link_table.c.role_id == member_role_id)
    ).all()

    if not member_org_users:
        logger.info("No existing Member role assignments to migrate")
        record_custom_event(MEMBER_TO_COLLABORATOR_MIGRATION_EVENT, {"users_migrated": 0})
        return

    org_user_ids = [row.organization_user_id for row in member_org_users]

    existing_roles_by_org_user: dict[uuid.UUID, set[uuid.UUID]] = defaultdict(set)
    for row in connection.execute(
        sa.select(link_table.c.organization_user_id, link_table.c.role_id).where(
            link_table.c.organization_user_id.in_(org_user_ids)
        )
    ):
        existing_roles_by_org_user[row.organization_user_id].add(row.role_id)

    new_role_ids = {ORG_COLLABORATOR_ID, *GRANULAR_APPLICATION_ROLE_IDS}
    role_names = {
        row.role_id: row.role_name
        for row in connection.execute(
            sa.select(_role_table.c.role_id, _role_table.c.role_name).where(
                _role_table.c.role_id.in_({member_role_id, *new_role_ids})
            )
        )
    }
    audit_event_id = LookupRegistry.get_lookup_int_for_enum(
        LkOrganizationAuditEvent, OrganizationAuditEvent.USER_UPDATED
    )

    role_links_to_insert: list[dict] = []
    audit_rows: list[dict] = []
    for org_user in member_org_users:
        existing_role_ids = existing_roles_by_org_user[org_user.organization_user_id]

        # A user holding both Admin and Member keeps just Admin: only the Member
        # role is removed, nothing is added.
        if ORG_ADMIN_ID in existing_role_ids:
            added_role_ids: set[uuid.UUID] = set()
        else:
            added_role_ids = new_role_ids - existing_role_ids

        role_links_to_insert.extend(
            {"organization_user_id": org_user.organization_user_id, "role_id": role_id}
            for role_id in added_role_ids
        )

        audit_rows.append(
            {
                "organization_audit_id": uuid.uuid4(),
                "user_id": system_user_id,
                "organization_id": org_user.organization_id,
                "organization_audit_event_id": audit_event_id,
                "target_user_id": org_user.user_id,
                "audit_metadata": build_role_change_metadata(
                    scope="organization",
                    application_id=None,
                    field="role_ids",
                    added_role_ids=added_role_ids,
                    removed_role_ids={member_role_id},
                    role_names=role_names,
                    source="migration",
                    revision_id=revision_id,
                ),
            }
        )

        logger.info(
            "Migrated user's Member role to Collaborator",
            extra={
                "user_id": org_user.user_id,
                "organization_id": org_user.organization_id,
                "added_role_ids": [str(role_id) for role_id in added_role_ids],
                "removed_role_ids": [str(member_role_id)],
            },
        )

    if role_links_to_insert:
        connection.execute(sa.insert(link_table), role_links_to_insert)
    connection.execute(
        sa.delete(link_table).where(
            link_table.c.organization_user_id.in_(org_user_ids),
            link_table.c.role_id == member_role_id,
        )
    )
    connection.execute(sa.insert(_organization_audit_table), audit_rows)

    users_migrated = len(member_org_users)
    logger.info(
        "Migrated existing Member role assignments to Collaborator",
        extra={"users_migrated": users_migrated},
    )
    record_custom_event(MEMBER_TO_COLLABORATOR_MIGRATION_EVENT, {"users_migrated": users_migrated})


def _migrate_pending_invitation_roles(connection: sa.Connection, member_role_id: uuid.UUID) -> None:
    """Swap the legacy Member role on still-pending invitations to Collaborator,
    so an invitee who accepts later gets the new role set instead of the
    retired Member role. Just the base role swap is needed here -
    org_invitation_response() already grants the granular application-role
    bundle at accept time whenever Collaborator is among the linked roles.
    An invitation that also carries Admin just loses Member, mirroring the
    org_user handling, so it can't end up with two base roles.
    """
    invitation_table = _organization_invitation_table
    link_table = _link_organization_invitation_to_role_table

    pending_invitation_ids = (
        connection.execute(
            sa.select(invitation_table.c.organization_invitation_id)
            .join(
                link_table,
                link_table.c.organization_invitation_id
                == invitation_table.c.organization_invitation_id,
            )
            .where(
                link_table.c.role_id == member_role_id,
                invitation_table.c.accepted_at.is_(None),
                invitation_table.c.rejected_at.is_(None),
            )
        )
        .scalars()
        .all()
    )

    if not pending_invitation_ids:
        return

    _swap_invitation_member_role_to_collaborator(connection, member_role_id, pending_invitation_ids)

    logger.info(
        "Migrated pending invitation role assignments from Member to Collaborator",
        extra={"invitation_count": len(pending_invitation_ids)},
    )


def _swap_invitation_member_role_to_collaborator(
    connection: sa.Connection,
    member_role_id: uuid.UUID,
    invitation_ids: Sequence[uuid.UUID],
) -> None:
    """Replace Member with Collaborator on the given invitations. An invitation
    that already has Admin or Collaborator just loses Member, so it can't end up
    with two base roles.
    """
    link_table = _link_organization_invitation_to_role_table

    existing_roles_by_invitation: dict[uuid.UUID, set[uuid.UUID]] = defaultdict(set)
    for row in connection.execute(
        sa.select(link_table.c.organization_invitation_id, link_table.c.role_id).where(
            link_table.c.organization_invitation_id.in_(invitation_ids)
        )
    ):
        existing_roles_by_invitation[row.organization_invitation_id].add(row.role_id)

    collaborator_links_to_insert = [
        {"organization_invitation_id": invitation_id, "role_id": ORG_COLLABORATOR_ID}
        for invitation_id in invitation_ids
        if ORG_COLLABORATOR_ID not in existing_roles_by_invitation[invitation_id]
        and ORG_ADMIN_ID not in existing_roles_by_invitation[invitation_id]
    ]
    if collaborator_links_to_insert:
        connection.execute(sa.insert(link_table), collaborator_links_to_insert)

    connection.execute(
        sa.delete(link_table).where(
            link_table.c.organization_invitation_id.in_(invitation_ids),
            link_table.c.role_id == member_role_id,
        )
    )


def _ensure_system_user(connection: sa.Connection, system_user_id: uuid.UUID) -> None:
    existing = connection.execute(
        sa.select(_user_table.c.user_id).where(_user_table.c.user_id == system_user_id)
    ).first()
    if existing is not None:
        return

    _ensure_user_type_lookup(connection)
    connection.execute(
        sa.insert(_user_table).values(
            user_id=system_user_id,
            user_type_id=LookupRegistry.get_lookup_int_for_enum(
                LkUserType, UserType.INTERNAL_SYSTEM_USER
            ),
        )
    )
    logger.info(
        "Provisioned system user for Member-to-Collaborator migration audit records",
        extra={"system_user_id": system_user_id},
    )


def _ensure_user_type_lookup(connection: sa.Connection) -> None:
    """Provision the lk_user_type row for INTERNAL_SYSTEM_USER if it's missing.

    On a fresh database, sync_lookup_values() (which normally populates this
    table) only runs after all Alembic migrations finish, so this migration's
    system user can't rely on that row already existing.
    """
    user_type_id = LookupRegistry.get_lookup_int_for_enum(LkUserType, UserType.INTERNAL_SYSTEM_USER)
    existing = connection.execute(
        sa.select(_lk_user_type_table.c.user_type_id).where(
            _lk_user_type_table.c.user_type_id == user_type_id
        )
    ).first()
    if existing is not None:
        return

    connection.execute(
        sa.insert(_lk_user_type_table).values(
            user_type_id=user_type_id, description=UserType.INTERNAL_SYSTEM_USER
        )
    )


# Local table definitions for delete_member_role, for the same reason as the ones
# above. Each lists only the columns delete_member_role touches.
_link_role_privilege_table = sa.Table(
    "link_role_privilege",
    sa.MetaData(),
    sa.Column("role_id", sa.UUID(), primary_key=True),
    sa.Column("privilege_id", sa.Integer(), primary_key=True),
    schema=Schemas.API,
)

_link_role_role_type_table = sa.Table(
    "link_role_role_type",
    sa.MetaData(),
    sa.Column("role_id", sa.UUID(), primary_key=True),
    sa.Column("role_type_id", sa.Integer(), primary_key=True),
    schema=Schemas.API,
)

# Tables that assign a role to a user. None of them may still reference the
# Member role when it's deleted, since that would remove someone's access.
_role_assignment_tables = [
    _organization_user_role_table,
    sa.Table(
        "application_user_role",
        sa.MetaData(),
        sa.Column("application_user_id", sa.UUID(), primary_key=True),
        sa.Column("role_id", sa.UUID(), primary_key=True),
        schema=Schemas.API,
    ),
    sa.Table(
        "agency_user_role",
        sa.MetaData(),
        sa.Column("agency_user_id", sa.UUID(), primary_key=True),
        sa.Column("role_id", sa.UUID(), primary_key=True),
        schema=Schemas.API,
    ),
    sa.Table(
        "internal_user_role",
        sa.MetaData(),
        sa.Column("user_id", sa.UUID(), primary_key=True),
        sa.Column("role_id", sa.UUID(), primary_key=True),
        schema=Schemas.API,
    ),
]


def delete_member_role(connection: sa.Connection) -> None:
    """Delete the retired Member role once every user has been moved off it.

    Fails without deleting anything if a user still holds Member or a pending
    invitation still grants it, since deleting it would silently remove that
    access. Invitations that were already accepted or rejected keep their
    history, pointing to Collaborator instead. Safe to re-run: does nothing once
    the role is gone.
    """
    member_role_id = LEGACY_ORG_MEMBER_ROLE_ID

    role_exists = connection.execute(
        sa.select(sa.literal(True)).where(_role_table.c.role_id == member_role_id)
    ).scalar()
    if not role_exists:
        logger.info("Member role already deleted")
        return

    invitation_table = _organization_invitation_table
    invitation_link_table = _link_organization_invitation_to_role_table
    is_answered_invitation = sa.or_(
        invitation_table.c.accepted_at.is_not(None),
        invitation_table.c.rejected_at.is_not(None),
    )
    member_invitation_links = invitation_link_table.c.role_id == member_role_id

    remaining_assignments = {
        table.name: connection.execute(
            sa.select(sa.func.count()).select_from(table).where(table.c.role_id == member_role_id)
        ).scalar_one()
        for table in _role_assignment_tables
    }
    remaining_assignments["pending organization invitations"] = connection.execute(
        sa.select(sa.func.count())
        .select_from(invitation_link_table)
        .join(
            invitation_table,
            invitation_table.c.organization_invitation_id
            == invitation_link_table.c.organization_invitation_id,
        )
        .where(member_invitation_links, sa.not_(is_answered_invitation))
    ).scalar_one()
    remaining_assignments = {name: count for name, count in remaining_assignments.items() if count}
    if remaining_assignments:
        raise Exception(
            f"Member role is still assigned, run the member to collaborator migration first: {remaining_assignments}"
        )

    # Already accepted or rejected invitations keep their history, pointing to
    # Collaborator instead of the retired role
    answered_member_invitation_ids = (
        connection.execute(
            sa.select(invitation_link_table.c.organization_invitation_id)
            .join(
                invitation_table,
                invitation_table.c.organization_invitation_id
                == invitation_link_table.c.organization_invitation_id,
            )
            .where(member_invitation_links, is_answered_invitation)
        )
        .scalars()
        .all()
    )
    if answered_member_invitation_ids:
        _swap_invitation_member_role_to_collaborator(
            connection, member_role_id, answered_member_invitation_ids
        )

    # Both link tables have a foreign key to role with no cascade delete, so their
    # rows have to go before the role row
    connection.execute(
        sa.delete(_link_role_privilege_table).where(
            _link_role_privilege_table.c.role_id == member_role_id
        )
    )
    connection.execute(
        sa.delete(_link_role_role_type_table).where(
            _link_role_role_type_table.c.role_id == member_role_id
        )
    )
    connection.execute(sa.delete(_role_table).where(_role_table.c.role_id == member_role_id))

    logger.info(
        "Deleted Member role",
        extra={"updated_invitation_count": len(answered_member_invitation_ids)},
    )
