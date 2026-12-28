"""Author revision history and indexes for the Studio and reader feeds."""
from alembic import op
import sqlalchemy as sa

revision = "c4136ac70a08"
down_revision = "f11021ebbfb9"


def upgrade():
    op.create_table(
        "post_revisions",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("post_id", sa.Uuid(), sa.ForeignKey("posts.id", ondelete="CASCADE"), nullable=False),
        sa.Column("saved_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("snapshot", sa.JSON(), nullable=False),
    )
    op.create_index("ix_post_revisions_post_id", "post_revisions", ["post_id"])
    op.create_index("ix_posts_public_feed", "posts", ["blog_id", "status", "published_at", "id"])
    op.create_index("ix_posts_studio_feed", "posts", ["blog_id", "created_at", "id"])


def downgrade():
    op.drop_index("ix_posts_studio_feed", table_name="posts")
    op.drop_index("ix_posts_public_feed", table_name="posts")
    op.drop_table("post_revisions")
