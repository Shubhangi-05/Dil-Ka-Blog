
import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class BlogCreate(BaseModel):
    slug: str = Field(min_length=3, max_length=150)
    template: str = Field(min_length=1, max_length=50)
    default_language: str = Field(default="en", max_length=10)

    name: str = Field(min_length=1, max_length=150)
    description: str = ""
    about: str = ""


class BlogUpdate(BaseModel):
    slug: str | None = Field(default=None, min_length=3, max_length=150)
    template: str | None = Field(default=None, min_length=1, max_length=50)

    name: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = None
    about: str | None = None


class BlogTranslationResponse(BaseModel):
    id: uuid.UUID
    language: str
    name: str
    description: str
    about: str
    status: str
    source: str
    approved_at: datetime | None

    model_config = ConfigDict(from_attributes=True)


class BlogResponse(BaseModel):
    id: uuid.UUID
    owner_id: uuid.UUID
    slug: str
    template: str
    default_language: str
    created_at: datetime
    updated_at: datetime
    translations: list[BlogTranslationResponse]

    model_config = ConfigDict(from_attributes=True)
