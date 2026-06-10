"""
Storage service abstraction.
MVP uses local filesystem. Swap implementation for S3/R2 without changing callers.
"""
import os
import uuid
import shutil
from pathlib import Path
from fastapi import UploadFile

from app.core.config import settings


def _ensure_dir(subdir: str) -> Path:
    path = Path(settings.UPLOAD_DIR) / subdir
    path.mkdir(parents=True, exist_ok=True)
    return path


async def save_upload(file: UploadFile, subdir: str = "misc") -> str:
    """Save an uploaded file. Returns the relative path (from UPLOAD_DIR)."""
    ext = Path(file.filename).suffix if file.filename else ".bin"
    filename = f"{uuid.uuid4().hex}{ext}"
    dest_dir = _ensure_dir(subdir)
    dest = dest_dir / filename

    with open(dest, "wb") as f:
        content = await file.read()
        f.write(content)

    return f"{subdir}/{filename}"


def delete_file(relative_path: str) -> None:
    full = Path(settings.UPLOAD_DIR) / relative_path
    if full.exists():
        full.unlink()


def get_full_path(relative_path: str) -> Path:
    return Path(settings.UPLOAD_DIR) / relative_path
