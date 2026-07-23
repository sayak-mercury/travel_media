import aiofiles
import io
import uuid
from pathlib import Path
from fastapi import HTTPException, UploadFile
from PIL import Image
from pillow_heif import register_heif_opener
from config import settings

register_heif_opener()  # teach Pillow to open HEIC/HEIF files

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"}
_HEIC_EXTENSIONS = {".heic", ".heif"}

# HEIC/HEIF brand identifiers at bytes 8-11 (after the ftyp box)
_HEIF_BRANDS = {b"heic", b"heix", b"hevc", b"hevx", b"heim", b"heis", b"hevm", b"hevs", b"mif1", b"msf1"}


def _detect_mime(header: bytes) -> bool:
    """Return True if the first bytes match a known safe image format."""
    if header[:3] == b"\xff\xd8\xff":
        return True
    if header[:8] == b"\x89PNG\r\n\x1a\n":
        return True
    if header[:4] == b"RIFF" and header[8:12] == b"WEBP":
        return True
    if header[4:8] == b"ftyp" and header[8:12] in _HEIF_BRANDS:
        return True
    return False


async def save_image(file: UploadFile, subfolder: str) -> str:
    """Save an uploaded image to uploads/<subfolder>/ and return its URL path.

    HEIC/HEIF files (iPhone photos) are transparently converted to JPEG so
    all browsers can display them without special support.
    """
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(400, "Only jpg/png/webp/heic allowed")

    data = await file.read()
    if not _detect_mime(data[:12]):
        raise HTTPException(400, "File content does not match an allowed image format")

    if ext in _HEIC_EXTENSIONS:
        # Convert HEIC → JPEG in memory; strip EXIF to avoid orientation surprises
        img = Image.open(io.BytesIO(data))
        buf = io.BytesIO()
        img.convert("RGB").save(buf, format="JPEG", quality=90)
        data = buf.getvalue()
        ext = ".jpg"

    filename = f"{uuid.uuid4()}{ext}"
    dest = Path(settings.UPLOAD_DIR) / subfolder / filename
    dest.parent.mkdir(parents=True, exist_ok=True)
    async with aiofiles.open(dest, "wb") as f:
        await f.write(data)
    return f"/uploads/{subfolder}/{filename}"
