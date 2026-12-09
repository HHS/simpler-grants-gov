"""migrate members to collaborator role

Revision ID: 5ec60bfb1265
Revises: 3f6a1c9e2b7d
Create Date: 2026-12-02 16:00:02.968554

"""

import uuid

from alembic import context, op

from src.db.migrations.utils import migrate_members_to_collaborator

# revision identifiers, used by Alembic.
revision = "5ec60bfb1265"
down_revision = "3f6a1c9e2b7d"
branch_labels = None
depends_on = None

# Dedicated system user this migration provisions to act as the audit actor for
# the organization_audit rows it writes - fixed so re-running is idempotent.
MEMBER_TO_COLLABORATOR_MIGRATION_SYSTEM_USER_ID = uuid.UUID("8f1b6a3e-2c4d-4e7a-9b1c-5d6e7f8a9b0c")


def upgrade():
    # Queries existing role assignments to decide what to backfill, which can't
    # run when only generating SQL (offline mode).
    if not context.is_offline_mode():
        migrate_members_to_collaborator(
            op.get_bind(),
            system_user_id=MEMBER_TO_COLLABORATOR_MIGRATION_SYSTEM_USER_ID,
            revision_id=revision,
        )


def downgrade():
    # Not reversible - treated as a fix forward.
    pass
