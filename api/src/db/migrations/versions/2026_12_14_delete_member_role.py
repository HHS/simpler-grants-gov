"""delete member role

Revision ID: 412f5a7abb44
Revises: 8d2f4a6c1e93
Create Date: 2026-12-14 16:30:00.000000

"""

from alembic import context, op

from src.db.migrations.utils import delete_member_role

# revision identifiers, used by Alembic.
revision = "412f5a7abb44"
down_revision = "8d2f4a6c1e93"
branch_labels = None
depends_on = None


def upgrade():
    # Checks for remaining Member assignments before deleting, which can't run
    # when only generating SQL (offline mode).
    if not context.is_offline_mode():
        delete_member_role(op.get_bind())


def downgrade():
    # Not reversible - treated as a fix forward.
    pass
