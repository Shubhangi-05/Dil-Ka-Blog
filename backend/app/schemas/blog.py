
import uuid
from typing import Literal, Annotated
from pydantic import field_validator
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


Section = Literal["intro", "featured", "posts", "topics", "about"]


class Design(BaseModel):
    template: Literal["journal", "technical", "poetry"]
    palette: Literal["clay", "forest", "indigo", "rose", "midnight", "paper"]
    font: Literal["serif", "sans", "mono"]
    spacing: Literal["compact", "relaxed"]
    hero: Literal["centered", "split", "minimal"] = "centered"
    layout: Literal["grid", "list", "magazine"] = "list"
    corners: Literal["square", "soft", "round"] = "soft"
    sections: list[Section] | None = None
    accent: Annotated[str, Field(pattern=r"^#[0-9a-fA-F]{6}$")] | None = None

    @field_validator("sections")
    @classmethod
    def valid_sections(cls, value):
        if value is not None and ("posts" not in value or len(set(value)) != len(value)):
            raise ValueError("Include posts and use each section only once")
        return value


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
