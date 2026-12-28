import os
from pathlib import Path
from uuid import uuid4, UUID

from fastapi import APIRouter, Depends, HTTPException, UploadFile
from fastapi.responses import FileResponse
from PIL import Image, ImageOps, UnidentifiedImageError

from app.dependencies.auth import get_current_user

router = APIRouter(prefix="/api/v1/media", tags=["Media"])
root = Path(os.getenv("UPLOAD_DIR", "uploads"))


@router.post("", dependencies=[Depends(get_current_user)], status_code=201)
def upload_image(file: UploadFile):
    if file.size is None or file.size > 5 * 1024 * 1024:
        raise HTTPException(413, "Choose an image up to 5 MB")
    try:
        with Image.open(file.file, formats=["PNG", "JPEG", "WEBP"]) as image:
            if image.width * image.height > 20_000_000:
                raise HTTPException(413, "Choose an image under 20 megapixels")
            image.thumbnail((1920, 1920))
            result = ImageOps.exif_transpose(image).convert("RGBA")
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError):
        raise HTTPException(422, "Choose a valid PNG, JPEG or WebP image")

    root.mkdir(parents=True, exist_ok=True)
    key = uuid4()
    result.save(root / f"{key}.webp", "WEBP", quality=85)
    return {"url": f"/api/v1/media/{key}.webp"}


@router.get("/{key}.webp")
def read_image(key: UUID):
    path = root / f"{key}.webp"
    if not path.is_file():
        raise HTTPException(404, "Image not found")
    return FileResponse(path, media_type="image/webp",
                        headers={"Cache-Control": "public, max-age=31536000, immutable"})
