
import uuid
from typing import Literal
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class Design(BaseModel):
    template: Literal["journal", "technical", "poetry"]
    palette: Literal["clay", "forest", "indigo", "rose"]
    font: Literal["serif", "sans", "mono"]
    spacing: Literal["compact", "relaxed"]


class BlogCreate(BaseModel):
    slug: str = Field(min_length=3, max_length=150, pattern=r"^[\p{L}\p{M}\p{N}_-]+$")
    template: Literal["poetry", "technical", "journal"]
    default_language: str = Field(default="en", max_length=10)

    name: str = Field(min_length=1, max_length=150)
    description: str = ""
    about: str = ""


class BlogUpdate(BaseModel):
    design: Design | None = None
    slug: str | None = Field(default=None, min_length=3, max_length=150, pattern=r"^[\p{L}\p{M}\p{N}_-]+$")
    template: Literal["poetry", "technical", "journal"] | None = None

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
    design: Design | None = None
    id: uuid.UUID
    owner_id: uuid.UUID
    slug: str
    template: str
    default_language: str
    created_at: datetime
    updated_at: datetime
    translations: list[BlogTranslationResponse]

    model_config = ConfigDict(from_attributes=True)
