
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload
from datetime import datetime, timezone

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.models.blog import Blog
from app.models.translation import BlogTranslation
from app.schemas.blog import BlogCreate, BlogUpdate, BlogResponse


router = APIRouter(
    prefix="/api/v1/blogs",
    tags=["Blogs"]
)


def get_owned_blog(
    blog_id: UUID,
    user_id: UUID,
    db: Session
) -> Blog:
    blog = db.query(Blog).filter(
        Blog.id == blog_id,
        Blog.owner_id == user_id
    ).first()

    if blog is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Blog not found"
        )

    return blog


@router.post(
    "",
    response_model=BlogResponse,
    status_code=status.HTTP_201_CREATED
)
def create_blog(
    blog_data: BlogCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    existing_blog = db.query(Blog).filter(
        Blog.slug == blog_data.slug
    ).first()

    if existing_blog:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This blog slug is already taken"
        )

    blog = Blog(
        owner_id=current_user.id,
        slug=blog_data.slug,
        template=blog_data.template,
        default_language=blog_data.default_language
    )

    translation = BlogTranslation(
        language=blog_data.default_language,
        name=blog_data.name,
        description=blog_data.description,
        about=blog_data.about,
        status="draft",
        source="original"
    )

    blog.translations.append(translation)

    try:
        db.add(blog)
        db.commit()
        db.refresh(blog)

        return blog

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Could not create blog. The slug may already be taken."
        )


@router.get(
    "",
    response_model=list[BlogResponse]
)
def get_my_blogs(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    blogs = db.query(Blog).options(selectinload(Blog.translations)).filter(
        Blog.owner_id == current_user.id
    ).order_by(
        Blog.created_at.desc()
    ).all()

    return blogs


@router.get(
    "/{blog_id}",
    response_model=BlogResponse
)
def get_blog(
    blog_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_owned_blog(
        blog_id,
        current_user.id,
        db
    )


@router.patch(
    "/{blog_id}",
    response_model=BlogResponse
)
def update_blog(
    blog_id: UUID,
    blog_data: BlogUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    blog = get_owned_blog(
        blog_id,
        current_user.id,
        db
    )

    changes = blog_data.model_dump(exclude_unset=True)
    if "design" in changes:
        blog.design = changes.pop("design")
        if blog.design:
            changes["template"] = blog.design["template"]
    elif changes.get("template") and changes["template"] != blog.template:
        blog.design = None

    # Ignore explicit nulls for fields that must have values.
    changes = {
        key: value
        for key, value in changes.items()
        if value is not None
    }

    # Update blog-level fields.
    if "slug" in changes:
        existing_blog = db.query(Blog).filter(
            Blog.slug == changes["slug"],
            Blog.id != blog.id
        ).first()

        if existing_blog:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This blog slug is already taken"
            )

        blog.slug = changes.pop("slug")

    if "template" in changes:
        blog.template = changes.pop("template")

    # Update the translation for the blog's default language.
    translation_fields = {"name", "description", "about"}
    translation_changes = {
        key: changes.pop(key)
        for key in list(changes.keys())
        if key in translation_fields
    }

    if translation_changes:
        translation = db.query(BlogTranslation).filter(
            BlogTranslation.blog_id == blog.id,
            BlogTranslation.language == blog.default_language
        ).first()

        if translation is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Default language translation not found"
            )

        for key, value in translation_changes.items():
            setattr(translation, key, value)

    try:
        db.commit()
        db.refresh(blog)
        return blog

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Could not update blog. The slug may already be taken."
        )


@router.delete(
    "/{blog_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def delete_blog(
    blog_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    blog = get_owned_blog(
        blog_id,
        current_user.id,
        db
    )

    db.delete(blog)
    db.commit()

    return None


@router.patch(
    "/{blog_id}/publish",
    response_model=BlogResponse
)
def publish_blog(
    blog_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    blog = get_owned_blog(blog_id, current_user.id, db)

    translation = db.query(BlogTranslation).filter(
        BlogTranslation.blog_id == blog.id,
        BlogTranslation.language == blog.default_language
    ).first()

    if translation is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Default language translation not found"
        )

    translation.status = "published"
    translation.approved_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(blog)

    return blog


@router.patch(
    "/{blog_id}/unpublish",
    response_model=BlogResponse
)
def unpublish_blog(
    blog_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    blog = get_owned_blog(blog_id, current_user.id, db)

    translation = db.query(BlogTranslation).filter(
        BlogTranslation.blog_id == blog.id,
        BlogTranslation.language == blog.default_language
    ).first()

    if translation:
        translation.status = "draft"
        translation.approved_at = None

    db.commit()
    db.refresh(blog)

    return blog
