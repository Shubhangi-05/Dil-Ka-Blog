
import uuid
from typing import Literal
from datetime import datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator
)


class PostCreate(BaseModel):
    slug: str = Field(min_length=1, max_length=200, pattern=r"^[\p{L}\p{M}\p{N}_-]+$")
    default_language: str = Field(default="en", max_length=10)

    status: Literal['published', 'draft'] = 'draft'
    title: str = Field(min_length=1, max_length=300)
    excerpt: str = ""
    content: str = Field(min_length=1)

    tags: list[str] = Field(default_factory=list)
    is_featured: bool = False
    cover_image_url: str | None = Field(default=None, max_length=1000)


class PostUpdate(BaseModel):
    status: Literal['published', 'draft'] | None = None
    slug: str | None = Field(default=None, min_length=1, max_length=200, pattern=r"^[\p{L}\p{M}\p{N}_-]+$")
    title: str | None = Field(default=None, min_length=1, max_length=300)
    excerpt: str | None = None
    content: str | None = Field(default=None, min_length=1)

    tags: list[str] | None = None
    is_featured: bool | None = None
    cover_image_url: str | None = Field(default=None, max_length=1000)


class PostTranslationResponse(BaseModel):
    id: uuid.UUID
    language: str
    title: str
    excerpt: str
    content: str
    status: str
    source: str
    approved_at: datetime | None

    model_config = ConfigDict(from_attributes=True)


class PostResponse(BaseModel):
    id: uuid.UUID
    blog_id: uuid.UUID
    slug: str
    default_language: str
    status: str
    is_featured: bool
    cover_image_url: str | None
    published_at: datetime | None
    created_at: datetime
    updated_at: datetime

    tags: list[str] = Field(default_factory=list)
    translations: list[PostTranslationResponse]

    model_config = ConfigDict(from_attributes=True)

    @field_validator("tags", mode="before")
    @classmethod
    def extract_tag_names(cls, value):
        if value is None:
            return []
        return [
            tag.name if hasattr(tag, "name") else tag
            for tag in value
        ]
