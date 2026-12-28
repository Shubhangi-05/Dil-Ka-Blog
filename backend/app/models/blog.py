
import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    String,
    JSON,
    DateTime,
    ForeignKey
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Blog(Base):
    __tablename__ = "blogs"
    design: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4
    )

    owner_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    slug: Mapped[str] = mapped_column(
        String(150),
        unique=True,
        index=True,
        nullable=False
    )

    template: Mapped[str] = mapped_column(
        String(50),
        nullable=False
    )

    default_language: Mapped[str] = mapped_column(
        String(10),
        default="en",
        nullable=False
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

    owner: Mapped["User"] = relationship(
        back_populates="blogs"
    )

    posts: Mapped[list["Post"]] = relationship(
        back_populates="blog",
        cascade="all, delete-orphan"
    )

    translations: Mapped[list["BlogTranslation"]] = relationship(
        back_populates="blog",
        cascade="all, delete-orphan"
    )

    tags: Mapped[list["Tag"]] = relationship(
        back_populates="blog",
        cascade="all, delete-orphan"
    )
