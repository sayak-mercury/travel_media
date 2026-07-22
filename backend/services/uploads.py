import aiofiles
import uuid
from pathlib import Path
from fastapi import HTTPException, UploadFile
from config import settings

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


async def save_image(file: UploadFile, subfolder: str) -> str:
    """Save an uploaded image to uploads/<subfolder>/ and return its URL path."""
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(400, "Only jpg/png/webp allowed")
    filename = f"{uuid.uuid4()}{ext}"
    dest = Path(settings.UPLOAD_DIR) / subfolder / filename
    dest.parent.mkdir(parents=True, exist_ok=True)
    async with aiofiles.open(dest, "wb") as f:
        await f.write(await file.read())
    return f"/uploads/{subfolder}/{filename}"
