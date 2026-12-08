"""remove replacement characters from assistance listing program titles

Revision ID: 3f6a1c9e2b7d
Revises: 998d458b98ee
Create Date: 2026-11-30 12:00:00.000000

"""

from alembic import op

from src.db.migrations.utils import remove_replacement_characters_from_program_titles_statement

# revision identifiers, used by Alembic.
revision = "3f6a1c9e2b7d"
down_revision = "998d458b98ee"
branch_labels = None
depends_on = None


def upgrade():
    # Clean titles already loaded from legacy Grants.gov, new ones are
    # cleaned by the transformation process
    op.execute(remove_replacement_characters_from_program_titles_statement())


def downgrade():
    # The removed characters carried no recoverable data, nothing to restore
    pass
