
import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    String,
    Text,
    DateTime,
    ForeignKey,
    UniqueConstraint
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

class BlogTranslation(Base):
    __tablename__ = "blog_translations"

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4
    )

    blog_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("blogs.id", ondelete="CASCADE"),
        nullable=False
    )

    language: Mapped[str] = mapped_column(
        String(10),
        nullable=False
    )

    name: Mapped[str] = mapped_column(
        String(150),
        nullable=False
    )

    description: Mapped[str] = mapped_column(
        Text,
        default="",
        nullable=False
    )

    about: Mapped[str] = mapped_column(
        Text,
        default="",
        nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(20),
        default="draft",
        nullable=False
    )

    source: Mapped[str] = mapped_column(
        String(20),
        default="original",
        nullable=False
    )

    approved_at: Mapped[datetime | None] = mapped_column(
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
        back_populates="translations"
    )

    __table_args__ = (
        UniqueConstraint(
            "blog_id",
            "language",
            name="uq_blog_translation_language"
        ),
    )

class PostTranslation(Base):
    __tablename__ = "post_translations"

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4
    )

    post_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("posts.id", ondelete="CASCADE"),
        nullable=False
    )

    language: Mapped[str] = mapped_column(
        String(10),
        nullable=False
    )

    title: Mapped[str] = mapped_column(
        String(300),
        nullable=False
    )

    excerpt: Mapped[str] = mapped_column(
        Text,
        default="",
        nullable=False
    )

    content: Mapped[str] = mapped_column(
        Text,
        nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(20),
        default="draft",
        nullable=False
    )

    source: Mapped[str] = mapped_column(
        String(20),
        default="original",
        nullable=False
    )

    approved_at: Mapped[datetime | None] = mapped_column(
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

    post: Mapped["Post"] = relationship(
        back_populates="translations"
    )

    __table_args__ = (
        UniqueConstraint(
            "post_id",
            "language",
            name="uq_post_translation_language"
        ),
    )