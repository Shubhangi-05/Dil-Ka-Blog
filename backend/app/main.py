from app.routers.media import router as media_router
from app.routers.ai import router as ai_router

from fastapi import FastAPI
from app.local_ai import lifespan
from sqlalchemy import text
from app.database import settings, get_db
from app.routers.auth import router as auth_router
from app.routers.blog import router as blogs_router
from app.routers.post import router as posts_router
from app.routers.public import router as public_router
from app.routers.translation import router as translations_router

app = FastAPI(
    lifespan=lifespan,
    title=settings.APP_NAME
)


app.include_router(auth_router)
app.include_router(media_router)
app.include_router(ai_router)
app.include_router(blogs_router)
app.include_router(posts_router)
app.include_router(public_router)
app.include_router(translations_router)

@app.get("/")
def root():
    return {"message": "Dil Ka Blog API is running"}


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.get("/health/db")
def database_health():
    db = next(get_db())

    try:
        db.execute(text("SELECT 1"))
        return {"database": "connected"}
    finally:
        db.close()
