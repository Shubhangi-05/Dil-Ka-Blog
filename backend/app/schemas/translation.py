
from pydantic import BaseModel, Field


class BlogTranslationCreate(BaseModel):
    language: str = Field(min_length=2, max_length=10)
    name: str = Field(min_length=1, max_length=150)
    description: str = ""
    about: str = ""


class BlogTranslationUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = None
    about: str | None = None


class PostTranslationCreate(BaseModel):
    language: str = Field(min_length=2, max_length=10)
    title: str = Field(min_length=1, max_length=300)
    excerpt: str = ""
    content: str = Field(min_length=1)


class PostTranslationUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=300)
    excerpt: str | None = None
    content: str | None = Field(default=None, min_length=1)
