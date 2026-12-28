
import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    String,
    Boolean,
    Index,
    DateTime,
    ForeignKey,
    UniqueConstraint
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.tag import post_tags

class Post(Base):
    __tablename__ = "posts"

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4
    )

    blog_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("blogs.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    slug: Mapped[str] = mapped_column(
        String(200),
        nullable=False
    )

    default_language: Mapped[str] = mapped_column(
        String(10),
        default="en",
        nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(20),
        default="draft",
        nullable=False
    )

    is_featured: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False
    )

    cover_image_url: Mapped[str | None] = mapped_column(
        String(1000),
        nullable=True
    )

    published_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    blog: Mapped["Blog"] = relationship(
        back_populates="posts"
    )

    translations: Mapped[list["PostTranslation"]] = relationship(
        back_populates="post",
        cascade="all, delete-orphan"
    )

    tags: Mapped[list["Tag"]] = relationship(
        secondary=post_tags,
        back_populates="posts"
    )

    __table_args__ = (
        Index("ix_posts_public_feed", "blog_id", "status", "published_at", "id"),
        Index("ix_posts_studio_feed", "blog_id", "created_at", "id"),
        UniqueConstraint(
            "blog_id",
            "slug",
            name="uq_post_blog_slug"
        ),
    )
