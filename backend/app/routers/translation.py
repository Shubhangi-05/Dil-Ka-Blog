
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.models.blog import Blog
from app.models.post import Post
from app.models.translation import BlogTranslation, PostTranslation
from app.schemas.translation import (
    BlogTranslationCreate,
    BlogTranslationUpdate,
    PostTranslationCreate,
    PostTranslationUpdate
)


router = APIRouter(
    prefix="/api/v1",
    tags=["Translations"]
)


def get_owned_blog(blog_id: UUID, user_id: UUID, db: Session):
    blog = db.query(Blog).filter(
        Blog.id == blog_id,
        Blog.owner_id == user_id
    ).first()

    if blog is None:
        raise HTTPException(
            status_code=404,
            detail="Blog not found"
        )

    return blog


def get_owned_post(post_id: UUID, user_id: UUID, db: Session):
    post = (
        db.query(Post)
        .join(Blog, Post.blog_id == Blog.id)
        .filter(
            Post.id == post_id,
            Blog.owner_id == user_id
        )
        .first()
    )

    if post is None:
        raise HTTPException(
            status_code=404,
            detail="Post not found"
        )

    return post


def get_blog_translation(
    blog_id: UUID,
    language: str,
    db: Session
):
    translation = db.query(BlogTranslation).filter(
        BlogTranslation.blog_id == blog_id,
        BlogTranslation.language == language
    ).first()

    if translation is None:
        raise HTTPException(
            status_code=404,
            detail="Blog translation not found"
        )

    return translation


def get_post_translation(
    post_id: UUID,
    language: str,
    db: Session
):
    translation = db.query(PostTranslation).filter(
        PostTranslation.post_id == post_id,
        PostTranslation.language == language
    ).first()

    if translation is None:
        raise HTTPException(
            status_code=404,
            detail="Post translation not found"
        )

    return translation


# --------------------------------------------------
# BLOG TRANSLATIONS
# --------------------------------------------------

@router.post(
    "/blogs/{blog_id}/translations",
    response_model=None,
    status_code=status.HTTP_201_CREATED
)
def create_blog_translation(
    blog_id: UUID,
    data: BlogTranslationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    blog = get_owned_blog(blog_id, current_user.id, db)

    if data.language == blog.default_language:
        raise HTTPException(
            status_code=400,
            detail="This is already the blog's default language"
        )

    existing = db.query(BlogTranslation).filter(
        BlogTranslation.blog_id == blog.id,
        BlogTranslation.language == data.language
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="A translation for this language already exists"
        )

    translation = BlogTranslation(
        blog_id=blog.id,
        language=data.language,
        name=data.name,
        description=data.description,
        about=data.about,
        status="draft",
        source="manual"
    )

    db.add(translation)
    db.commit()
    db.refresh(translation)

    return translation


@router.patch(
    "/blogs/{blog_id}/translations/{language}"
)
def update_blog_translation(
    blog_id: UUID,
    language: str,
    data: BlogTranslationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_blog(blog_id, current_user.id, db)

    translation = get_blog_translation(blog_id, language, db)

    changes = data.model_dump(exclude_unset=True)

    for key, value in changes.items():
        if value is not None:
            setattr(translation, key, value)

    db.commit()
    db.refresh(translation)

    return translation


@router.patch(
    "/blogs/{blog_id}/translations/{language}/publish"
)
def publish_blog_translation(
    blog_id: UUID,
    language: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_blog(blog_id, current_user.id, db)

    translation = get_blog_translation(blog_id, language, db)

    if not translation.name.strip():
        raise HTTPException(
            status_code=400,
            detail="Blog name is required before publishing"
        )

    translation.status = "published"
    translation.approved_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(translation)

    return translation


@router.patch(
    "/blogs/{blog_id}/translations/{language}/unpublish"
)
def unpublish_blog_translation(
    blog_id: UUID,
    language: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_blog(blog_id, current_user.id, db)

    translation = get_blog_translation(blog_id, language, db)

    translation.status = "draft"
    translation.approved_at = None

    db.commit()
    db.refresh(translation)

    return translation


# --------------------------------------------------
# POST TRANSLATIONS
# --------------------------------------------------

@router.post(
    "/posts/{post_id}/translations",
    status_code=status.HTTP_201_CREATED
)
def create_post_translation(
    post_id: UUID,
    data: PostTranslationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    post = get_owned_post(post_id, current_user.id, db)

    if data.language == post.default_language:
        raise HTTPException(
            status_code=400,
            detail="This is already the post's default language"
        )

    existing = db.query(PostTranslation).filter(
        PostTranslation.post_id == post.id,
        PostTranslation.language == data.language
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="A translation for this language already exists"
        )

    translation = PostTranslation(
        post_id=post.id,
        language=data.language,
        title=data.title,
        excerpt=data.excerpt,
        content=data.content,
        status="draft",
        source="manual"
    )

    db.add(translation)
    db.commit()
    db.refresh(translation)

    return translation


@router.patch(
    "/posts/{post_id}/translations/{language}"
)
def update_post_translation(
    post_id: UUID,
    language: str,
    data: PostTranslationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_post(post_id, current_user.id, db)

    translation = get_post_translation(post_id, language, db)

    changes = data.model_dump(exclude_unset=True)

    for key, value in changes.items():
        if value is not None:
            setattr(translation, key, value)

    db.commit()
    db.refresh(translation)

    return translation


@router.patch(
    "/posts/{post_id}/translations/{language}/publish"
)
def publish_post_translation(
    post_id: UUID,
    language: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_post(post_id, current_user.id, db)

    translation = get_post_translation(post_id, language, db)

    if not translation.title.strip() or not translation.content.strip():
        raise HTTPException(
            status_code=400,
            detail="Title and content are required before publishing"
        )

    translation.status = "published"
    translation.approved_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(translation)

    return translation


@router.patch(
    "/posts/{post_id}/translations/{language}/unpublish"
)
def unpublish_post_translation(
    post_id: UUID,
    language: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_post(post_id, current_user.id, db)

    translation = get_post_translation(post_id, language, db)

    translation.status = "draft"
    translation.approved_at = None

    db.commit()
    db.refresh(translation)

    return translation


@router.delete("/posts/{post_id}/translations/{language}", status_code=204)
def delete_post_translation(
    post_id: UUID, language: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    parent = get_owned_post(post_id, current_user.id, db)
    if parent.default_language == language:
        raise HTTPException(400, "Cannot remove the original language")
    db.delete(get_post_translation(post_id, language, db))
    db.commit()


@router.delete("/blogs/{blog_id}/translations/{language}", status_code=204)
def delete_blog_translation(
    blog_id: UUID, language: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    parent = get_owned_blog(blog_id, current_user.id, db)
    if parent.default_language == language:
        raise HTTPException(400, "Cannot remove the original language")
    db.delete(get_blog_translation(blog_id, language, db))
    db.commit()
