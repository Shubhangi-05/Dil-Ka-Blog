
import uuid

from sqlalchemy import (
    String,
    Table,
    Column,
    ForeignKey,
    PrimaryKeyConstraint,
    UniqueConstraint
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


post_tags = Table(
    "post_tags",
    Base.metadata,

    Column(
        "post_id",
        ForeignKey("posts.id", ondelete="CASCADE"),
        nullable=False
    ),

    Column(
        "tag_id",
        ForeignKey("tags.id", ondelete="CASCADE"),
        nullable=False
    ),

    PrimaryKeyConstraint("post_id", "tag_id")
)


class Tag(Base):
    __tablename__ = "tags"

    id: Mapped[int] = mapped_column(
        primary_key=True,
        autoincrement=True
    )

    blog_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("blogs.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    name: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    blog: Mapped["Blog"] = relationship(
        back_populates="tags"
    )

    posts: Mapped[list["Post"]] = relationship(
        secondary=post_tags,
        back_populates="tags"
    )

    __table_args__ = (
        UniqueConstraint(
            "blog_id",
            "name",
            name="uq_tag_blog_name"
        ),
    )
