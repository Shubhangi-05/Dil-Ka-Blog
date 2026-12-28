
import uuid
from datetime import datetime

from pydantic import BaseModel
from app.schemas.blog import Design


class PublicBlogResponse(BaseModel):
    design: Design | None = None
    id: uuid.UUID
    slug: str
    template: str
    default_language: str

    language: str
    name: str
    description: str
    about: str


class PublicPostSummary(BaseModel):
    id: uuid.UUID
    slug: str
    title: str
    excerpt: str
    language: str

    tags: list[str]
    is_featured: bool
    cover_image_url: str | None
    published_at: datetime | None


class PublicPostResponse(PublicPostSummary):
    content: str
