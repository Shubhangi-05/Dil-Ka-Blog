"""Optional custom reading styles."""
from alembic import op
import sqlalchemy as sa

revision = "d4136ac70a09"
down_revision = "c4136ac70a08"


def upgrade():
    op.add_column("blogs", sa.Column("design", sa.JSON(), nullable=True))


def downgrade():
    op.drop_column("blogs", "design")
