
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload
import base64
import json

from sqlalchemy import or_
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.models.blog import Blog
from app.models.post import Post
from app.models.revision import Revision
from app.models.tag import Tag
from app.models.translation import PostTranslation
from app.schemas.post import PostCreate, PostUpdate, PostResponse


router = APIRouter(
    tags=["Posts"]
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


def get_owned_post(
    post_id: UUID,
    user_id: UUID,
    db: Session
) -> Post:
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
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found"
        )

    return post


def normalize_tag_names(names: list[str]) -> list[str]:
    # Remove surrounding whitespace, empty names and duplicates.
    # Preserve the first occurrence's spelling.
    result = []
    seen = set()

    for name in names:
        normalized = name.strip()

        if not normalized:
            continue
        if len(normalized) > 100:
            raise HTTPException(422, "Tags must be at most 100 characters")

        key = normalized.casefold()

        if key not in seen:
            seen.add(key)
            result.append(normalized)

    return result


def get_or_create_tags(
    blog: Blog,
    names: list[str],
    db: Session
) -> list[Tag]:
    normalized_names = normalize_tag_names(names)

    if not normalized_names:
        return []

    existing_tags = db.query(Tag).filter(
        Tag.blog_id == blog.id,
        Tag.name.in_(normalized_names)
    ).all()

    tags_by_name = {
        tag.name.casefold(): tag
        for tag in existing_tags
    }

    result = []

    for name in normalized_names:
        key = name.casefold()

        tag = tags_by_name.get(key)

        if tag is None:
            tag = Tag(
                blog_id=blog.id,
                name=name
            )
            db.add(tag)
            tags_by_name[key] = tag

        result.append(tag)

    return result


def set_visibility(post: Post, original: PostTranslation, visibility: str):
    now = datetime.now(timezone.utc)
    live = visibility == "published"
    post.status = original.status = visibility
    post.published_at = (post.published_at or now) if live else None
    original.approved_at = now if live else None


def encode_cursor(created_at: datetime, post_id: UUID) -> str:
    payload = {
        "created_at": created_at.isoformat(),
        "id": str(post_id)
    }

    encoded = base64.urlsafe_b64encode(
        json.dumps(payload).encode()
    )

    return encoded.decode()


def decode_cursor(cursor: str | None):
    if not cursor:
        return None

    try:
        decoded = base64.urlsafe_b64decode(cursor.encode())
        payload = json.loads(decoded.decode())

        created_at = datetime.fromisoformat(payload["created_at"])
        post_id = UUID(payload["id"])

        return created_at, post_id

    except (ValueError, KeyError, TypeError, json.JSONDecodeError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid pagination cursor"
        )

@router.post(
    "/api/v1/blogs/{blog_id}/posts",
    response_model=PostResponse,
    status_code=status.HTTP_201_CREATED
)
def create_post(
    blog_id: UUID,
    post_data: PostCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    blog = get_owned_blog(blog_id, current_user.id, db)

    post = Post(
        blog_id=blog.id,
        slug=post_data.slug,
        default_language=post_data.default_language,
        status="draft",
        is_featured=post_data.is_featured,
        cover_image_url=post_data.cover_image_url
    )

    translation = PostTranslation(
        language=post_data.default_language,
        title=post_data.title,
        excerpt=post_data.excerpt,
        content=post_data.content,
        status="draft",
        source="original"
    )

    post.translations.append(translation)
    set_visibility(post, translation, post_data.status)
    post.tags = get_or_create_tags(blog, post_data.tags, db)

    try:
        db.add(post)
        db.commit()
        db.refresh(post)
        return post

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Could not create post. The slug may already exist in this blog."
        )


@router.get(
    "/api/v1/blogs/{blog_id}/posts",
)
def get_blog_posts(
    blog_id: UUID,
    limit: int = Query(default=10, ge=1, le=50),
    cursor: str | None = Query(default=None),
    post_status: str | None = Query(default=None, alias="status"),
    featured: bool | None = Query(default=None),
    search: str | None = Query(default=None, max_length=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_blog(blog_id, current_user.id, db)

    query = db.query(Post).filter(
        Post.blog_id == blog_id
    )

    # Filter by draft/published status.
    if post_status:
        if post_status not in {"draft", "published"}:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Status must be draft or published"
            )

        query = query.filter(Post.status == post_status)

    # Filter featured/non-featured posts.
    if featured is not None:
        query = query.filter(Post.is_featured == featured)

    # Search the default-language title and excerpt.
    if search:
        search_term = f"%{search.strip()}%"

        matching_translation = db.query(PostTranslation.id).filter(
            PostTranslation.post_id == Post.id,
            PostTranslation.language == Post.default_language,
            or_(
                PostTranslation.title.ilike(search_term),
                PostTranslation.excerpt.ilike(search_term)
            )
        ).exists()

        query = query.filter(matching_translation)

    # Apply cursor.
    cursor_data = decode_cursor(cursor)

    if cursor_data:
        last_created_at, last_id = cursor_data

        query = query.filter(
            or_(
                Post.created_at < last_created_at,
                (
                    (Post.created_at == last_created_at)
                    & (Post.id < last_id)
                )
            )
        )

    # Fetch one extra record to determine whether another page exists.
    posts = (
        query.options(selectinload(Post.tags), selectinload(Post.translations))
        .order_by(Post.created_at.desc(), Post.id.desc())
        .limit(limit + 1)
        .all()
    )

    has_more = len(posts) > limit
    items = posts[:limit]

    next_cursor = None

    if has_more and items:
        last_post = items[-1]

        next_cursor = encode_cursor(
            last_post.created_at,
            last_post.id
        )

    return {
        "items": [PostResponse.model_validate(item) for item in items],
        "next_cursor": next_cursor,
        "has_more": has_more
    }


@router.get(
    "/api/v1/posts/{post_id}",
    response_model=PostResponse
)
def get_post(
    post_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_owned_post(post_id, current_user.id, db)


@router.patch(
    "/api/v1/posts/{post_id}",
    response_model=PostResponse
)
def update_post(
    post_id: UUID,
    post_data: PostUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    post = get_owned_post(post_id, current_user.id, db)
    blog = post.blog

    changes = post_data.model_dump(exclude_unset=True)
    if changes:
        db.add(Revision(post_id=post.id, snapshot=PostResponse.model_validate(post).model_dump(mode="json")))
        post.updated_at = datetime.now(timezone.utc)

    if "slug" in changes and changes["slug"] is not None:
        existing_post = db.query(Post).filter(
            Post.blog_id == post.blog_id,
            Post.slug == changes["slug"],
            Post.id != post.id
        ).first()

        if existing_post:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This post slug is already used in this blog"
            )

    translation_fields = {"title", "excerpt", "content"}

    translation_changes = {
        key: changes.pop(key)
        for key in list(changes.keys())
        if key in translation_fields
    }

    visibility = changes.pop("status", None)

    tags_changed = "tags" in changes
    new_tag_names = changes.pop("tags", None)

    for key, value in changes.items():
        setattr(post, key, value)

    if translation_changes:
        translation = next(
            (
                item for item in post.translations
                if item.language == post.default_language
            ),
            None
        )

        if translation is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Default language translation not found"
            )

        for key, value in translation_changes.items():
            if value is not None:
                setattr(translation, key, value)

    if visibility:
        original = next(t for t in post.translations if t.language == post.default_language)
        set_visibility(post, original, visibility)

    if tags_changed:
        post.tags = get_or_create_tags(
            blog,
            new_tag_names or [],
            db
        )

    try:
        db.commit()
        db.refresh(post)
        return post

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Could not update post. Check the slug and tag values."
        )


@router.delete(
    "/api/v1/posts/{post_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def delete_post(
    post_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    post = get_owned_post(post_id, current_user.id, db)

    db.delete(post)
    db.commit()

    return None


@router.patch(
    "/api/v1/posts/{post_id}/publish",
    response_model=PostResponse
)
def publish_post(
    post_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    post = get_owned_post(post_id, current_user.id, db)

    translation = next(
        (
            item for item in post.translations
            if item.language == post.default_language
        ),
        None
    )

    if translation is None or not translation.title.strip() or not translation.content.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A title and content are required before publishing"
        )

    set_visibility(post, translation, "published")

    db.commit()
    db.refresh(post)

    return post


@router.patch(
    "/api/v1/posts/{post_id}/unpublish",
    response_model=PostResponse
)
def unpublish_post(
    post_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    post = get_owned_post(post_id, current_user.id, db)

    post.status = "draft"
    post.published_at = None

    for translation in post.translations:
        if translation.language == post.default_language:
            translation.status = "draft"
            translation.approved_at = None

    db.commit()
    db.refresh(post)

    return post


@router.get("/api/v1/posts/{post_id}/revisions")
def revisions(
    post_id: UUID, db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_post(post_id, current_user.id, db)
    return (db.query(Revision).filter(Revision.post_id == post_id)
            .order_by(Revision.saved_at.desc()).limit(20).all())
