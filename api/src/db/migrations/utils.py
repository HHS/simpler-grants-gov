import logging
import uuid
from typing import Protocol

import sqlalchemy as sa
from sqlalchemy.orm import Session, selectinload

from src.adapters.newrelic.events import record_custom_event
from src.constants.lookup_constants import OrganizationAuditEvent, UserType
from src.constants.schema import Schemas
from src.constants.static_role_values import (
    GRANULAR_APPLICATION_ROLE_IDS,
    ORG_COLLABORATOR_ID,
    ORG_MEMBER_ID,
)
from src.db.migrations.constants import opportunity_search_index_queue_trigger_function
from src.db.models.entity_models import LinkOrganizationInvitationToRole, OrganizationInvitation
from src.db.models.lookup.lookup_registry import LookupRegistry
from src.db.models.lookup_models import LkUserType
from src.db.models.user_models import OrganizationUser, OrganizationUserRole, Role, User
from src.services.organizations_v1.organization_audit import (
    add_audit_event,
    build_role_change_metadata,
)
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


def migrate_members_to_collaborator(
    connection: sa.Connection,
    *,
    system_user_id: uuid.UUID,
    revision_id: str,
) -> None:
    """One-time backfill: swap every org user holding the legacy Member role to
    Collaborator plus the granular application-role bundle, organization-wide.

    Provisions a dedicated system user (idempotent) to act as the audit actor on
    the organization_audit rows this writes, since there's no real user behind an
    automated backfill, reusing the app's own add_audit_event so these rows look
    like any other role-change audit event. Safe to re-run: every step only acts
    on rows not already migrated.

    revision_id is the Alembic revision running this migration, stamped onto the
    audit_metadata of every row it writes so they can be queried/reconciled
    separately from ordinary API-driven role changes.
    """
    member_role_id = ORG_MEMBER_ID
    with Session(bind=connection) as session:
        system_user = _ensure_system_user(session, system_user_id)

        # Independent of org_users below - a pending invitation has no org_users
        # row yet, so it'd otherwise be skipped by the early return.
        _migrate_pending_invitation_roles(session, member_role_id)

        org_users = (
            session.execute(
                sa.select(OrganizationUser)
                .options(
                    selectinload(OrganizationUser.organization),
                    selectinload(OrganizationUser.user),
                )
                .join(
                    OrganizationUserRole,
                    OrganizationUserRole.organization_user_id
                    == OrganizationUser.organization_user_id,
                )
                .where(OrganizationUserRole.role_id == member_role_id)
            )
            .scalars()
            .all()
        )

        if not org_users:
            logger.info("No existing Member role assignments to migrate")
            record_custom_event(MEMBER_TO_COLLABORATOR_MIGRATION_EVENT, {"users_migrated": 0})
            return

        new_role_ids = {ORG_COLLABORATOR_ID, *GRANULAR_APPLICATION_ROLE_IDS}
        role_names = {
            row.role_id: row.role_name
            for row in session.execute(
                sa.select(Role.role_id, Role.role_name).where(
                    Role.role_id.in_({member_role_id, *new_role_ids})
                )
            )
        }

        for org_user in org_users:
            existing_role_ids = {link.role_id for link in org_user.organization_user_roles}
            added_role_ids = new_role_ids - existing_role_ids
            for role_id in added_role_ids:
                org_user.organization_user_roles.append(OrganizationUserRole(role_id=role_id))

            for link in [
                link for link in org_user.organization_user_roles if link.role_id == member_role_id
            ]:
                org_user.organization_user_roles.remove(link)

            add_audit_event(
                db_session=session,
                organization=org_user.organization,
                user=system_user,
                audit_event=OrganizationAuditEvent.USER_UPDATED,
                target_user=org_user.user,
                audit_metadata=build_role_change_metadata(
                    scope="organization",
                    application_id=None,
                    field="role_ids",
                    added_role_ids=added_role_ids,
                    removed_role_ids={member_role_id},
                    role_names=role_names,
                    source="migration",
                    revision_id=revision_id,
                ),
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

        session.flush()

    users_migrated = len(org_users)
    logger.info(
        "Migrated existing Member role assignments to Collaborator",
        extra={"users_migrated": users_migrated},
    )
    record_custom_event(MEMBER_TO_COLLABORATOR_MIGRATION_EVENT, {"users_migrated": users_migrated})


def _migrate_pending_invitation_roles(session: Session, member_role_id: uuid.UUID) -> None:
    """Swap the legacy Member role on still-pending invitations to Collaborator,
    so an invitee who accepts later gets the new role set instead of the
    retired Member role. Just the base role swap is needed here -
    org_invitation_response() already grants the granular application-role
    bundle at accept time whenever Collaborator is among the linked roles.
    """
    invitations = (
        session.execute(
            sa.select(OrganizationInvitation)
            .join(
                LinkOrganizationInvitationToRole,
                LinkOrganizationInvitationToRole.organization_invitation_id
                == OrganizationInvitation.organization_invitation_id,
            )
            .options(selectinload(OrganizationInvitation.linked_roles))
            .where(
                LinkOrganizationInvitationToRole.role_id == member_role_id,
                OrganizationInvitation.accepted_at.is_(None),
                OrganizationInvitation.rejected_at.is_(None),
            )
        )
        .scalars()
        .all()
    )

    for invitation in invitations:
        existing_role_ids = {link.role_id for link in invitation.linked_roles}
        if ORG_COLLABORATOR_ID not in existing_role_ids:
            invitation.linked_roles.append(
                LinkOrganizationInvitationToRole(role_id=ORG_COLLABORATOR_ID)
            )

        for link in [link for link in invitation.linked_roles if link.role_id == member_role_id]:
            invitation.linked_roles.remove(link)

    if invitations:
        logger.info(
            "Migrated pending invitation role assignments from Member to Collaborator",
            extra={"invitation_count": len(invitations)},
        )

    session.flush()


def _ensure_system_user(session: Session, system_user_id: uuid.UUID) -> User:
    system_user = session.get(User, system_user_id)
    if system_user is not None:
        return system_user

    _ensure_user_type_lookup(session)
    system_user = User(user_id=system_user_id, user_type=UserType.INTERNAL_SYSTEM_USER)
    session.add(system_user)
    logger.info(
        "Provisioned system user for Member-to-Collaborator migration audit records",
        extra={"system_user_id": system_user_id},
    )
    return system_user


def _ensure_user_type_lookup(session: Session) -> None:
    """Provision the lk_user_type row for INTERNAL_SYSTEM_USER if it's missing.

    On a fresh database, sync_lookup_values() (which normally populates this
    table) only runs after all Alembic migrations finish, so this migration's
    system user can't rely on that row already existing.
    """
    user_type_id = LookupRegistry.get_lookup_int_for_enum(LkUserType, UserType.INTERNAL_SYSTEM_USER)
    if session.get(LkUserType, user_type_id) is not None:
        return

    session.add(LkUserType(user_type_id=user_type_id, description=UserType.INTERNAL_SYSTEM_USER))
    session.flush()
