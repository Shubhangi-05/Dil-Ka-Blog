
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, selectinload
import base64
import json

from datetime import datetime
from sqlalchemy import or_
from app.models.tag import Tag
from app.database import get_db
from app.models.blog import Blog
from app.models.post import Post
from app.models.translation import BlogTranslation, PostTranslation
from app.schemas.public import (
    PublicBlogResponse,
    PublicPostSummary,
    PublicPostResponse
)


router = APIRouter(
    prefix="/api/v1/public",
    tags=["Public Blogs"]
)


def get_public_blog(
    blog_slug: str,
    db: Session
):
    blog = db.query(Blog).filter(
        Blog.slug == blog_slug
    ).first()

    if blog is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Blog not found"
        )

    default_translation = db.query(BlogTranslation).filter(
        BlogTranslation.blog_id == blog.id,
        BlogTranslation.language == blog.default_language,
        BlogTranslation.status == "published"
    ).first()

    if default_translation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Blog not found"
        )

    return blog, default_translation


def get_published_post_translation(
    post: Post,
    language: str | None,
    db: Session
):
    # Try the visitor's requested language first.
    if language and language != post.default_language:
        translation = db.query(PostTranslation).filter(
            PostTranslation.post_id == post.id,
            PostTranslation.language == language,
            PostTranslation.status == "published"
        ).first()

        if translation:
            return translation

    # Fall back to the post's default language.
    return db.query(PostTranslation).filter(
        PostTranslation.post_id == post.id,
        PostTranslation.language == post.default_language,
        PostTranslation.status == "published"
    ).first()


def make_post_response(post, translation):
    return {
        "id": post.id,
        "slug": post.slug,
        "title": translation.title,
        "excerpt": translation.excerpt,
        "content": translation.content,
        "language": translation.language,
        "tags": [tag.name for tag in post.tags],
        "is_featured": post.is_featured,
        "cover_image_url": post.cover_image_url,
        "published_at": post.published_at
    }


def encode_public_cursor(published_at: datetime, post_id: UUID) -> str:
    payload = {
        "published_at": published_at.isoformat(),
        "id": str(post_id)
    }

    encoded = base64.urlsafe_b64encode(
        json.dumps(payload).encode()
    )

    return encoded.decode()


def decode_public_cursor(cursor: str | None):
    if not cursor:
        return None

    try:
        decoded = base64.urlsafe_b64decode(cursor.encode())
        payload = json.loads(decoded.decode())

        published_at = datetime.fromisoformat(
            payload["published_at"]
        )

        post_id = UUID(payload["id"])

        return published_at, post_id

    except (ValueError, KeyError, TypeError, json.JSONDecodeError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid pagination cursor"
        )


@router.get(
    "/blogs/{blog_slug}",
    response_model=PublicBlogResponse
)
def get_public_blog_details(
    blog_slug: str,
    language: str | None = Query(default=None, max_length=10),
    db: Session = Depends(get_db)
):
    blog, default_translation = get_public_blog(blog_slug, db)

    translation = default_translation

    if language and language != blog.default_language:
        requested_translation = db.query(BlogTranslation).filter(
            BlogTranslation.blog_id == blog.id,
            BlogTranslation.language == language,
            BlogTranslation.status == "published"
        ).first()

        if requested_translation:
            translation = requested_translation

    return {
        "id": blog.id,
        "slug": blog.slug,
        "template": blog.template,
        "default_language": blog.default_language,
        "language": translation.language,
        "name": translation.name,
        "description": translation.description,
        "about": translation.about
    }


@router.get(
    "/blogs/{blog_slug}/posts"
)
def get_public_posts(
    blog_slug: str,
    language: str | None = Query(default=None, max_length=10),
    limit: int = Query(default=10, ge=1, le=50),
    cursor: str | None = Query(default=None),
    search: str | None = Query(default=None, max_length=100),
    tag: str | None = Query(default=None, max_length=50),
    db: Session = Depends(get_db)
):
    blog, _ = get_public_blog(blog_slug, db)

    query = (
        db.query(Post)
        .options(selectinload(Post.tags))
        .filter(
            Post.blog_id == blog.id,
            Post.status == "published",
            Post.published_at.is_not(None)
        )
    )

    # Filter by tag.
    if tag:
        query = (
            query
            .join(Post.tags)
            .filter(Tag.name.ilike(tag.strip()))
        )

    # Apply cursor.
    cursor_data = decode_public_cursor(cursor)

    if cursor_data:
        last_published_at, last_id = cursor_data

        query = query.filter(
            or_(
                Post.published_at < last_published_at,
                (
                    (Post.published_at == last_published_at)
                    & (Post.id < last_id)
                )
            )
        )

    query = query.order_by(
        Post.published_at.desc(),
        Post.id.desc()
    )

    result = []
    last_scanned_post = None
    has_more = False

    # Scan batches until we have enough posts with published translations.
    # This avoids returning incomplete pages when translations are missing.
    batch_size = max(limit * 2, 20)

    while len(result) <= limit:
        if last_scanned_post is None:
            batch = query.limit(batch_size).all()
        else:
            batch = query.filter(
                or_(
                    Post.published_at < last_scanned_post.published_at,
                    (
                        (Post.published_at == last_scanned_post.published_at)
                        & (Post.id < last_scanned_post.id)
                    )
                )
            ).limit(batch_size).all()

        # The first batch uses the original cursor.
        # Subsequent batches start after the last scanned post.
        if last_scanned_post is not None:
            batch_query = query.filter(
                or_(
                    Post.published_at < last_scanned_post.published_at,
                    (
                        (Post.published_at == last_scanned_post.published_at)
                        & (Post.id < last_scanned_post.id)
                    )
                )
            )

            batch = batch_query.limit(batch_size).all()

        if not batch:
            break

        for post in batch:
            last_scanned_post = post

            translation = get_published_post_translation(
                post,
                language,
                db
            )

            if translation is None:
                continue

            # Search within the selected published translation.
            if search:
                search_term = search.strip().casefold()

                if (
                    search_term not in translation.title.casefold()
                    and search_term not in (translation.excerpt or "").casefold()
                ):
                    continue

            result.append(
                make_post_response(post, translation)
            )

            if len(result) > limit:
                has_more = True
                break

        if has_more:
            break

        # Stop if there are no more records to scan.
        if len(batch) < batch_size:
            break

    items = result[:limit]

    next_cursor = None

    if has_more and items:
        last_item = items[-1]

        next_cursor = encode_public_cursor(
            last_item["published_at"],
            last_item["id"]
        )

    return {
        "items": items,
        "next_cursor": next_cursor,
        "has_more": has_more
    }


@router.get(
    "/blogs/{blog_slug}/posts/{post_slug}",
    response_model=PublicPostResponse
)
def get_public_post(
    blog_slug: str,
    post_slug: str,
    language: str | None = Query(default=None, max_length=10),
    db: Session = Depends(get_db)
):
    blog, _ = get_public_blog(blog_slug, db)

    post = (
        db.query(Post)
        .options(selectinload(Post.tags))
        .filter(
            Post.blog_id == blog.id,
            Post.slug == post_slug,
            Post.status == "published"
        )
        .first()
    )

    if post is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found"
        )

    translation = get_published_post_translation(
        post,
        language,
        db
    )

    if translation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found"
        )

    return make_post_response(post, translation)
