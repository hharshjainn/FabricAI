from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List

from app.db.database import get_db
from app.models.fabric import Fabric
from app.models.user import User
from app.schemas.schemas import FabricOut
from app.core.security import get_current_user
from app.services.storage import save_upload

router = APIRouter()

ALLOWED_CATEGORIES = ["shirting", "suiting", "kurta", "pyjama", "ethnic", "premium", "seasonal", "other"]
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}


@router.get("/", response_model=List[FabricOut])
def list_fabrics(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return db.query(Fabric).order_by(Fabric.created_at.desc()).all()


@router.post("/", response_model=FabricOut)
async def upload_fabric(
    name: str = Form(...),
    category: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail="Only JPEG/PNG/WebP images allowed")
    if category not in ALLOWED_CATEGORIES:
        raise HTTPException(status_code=400, detail=f"Category must be one of {ALLOWED_CATEGORIES}")

    image_path = await save_upload(file, subdir="fabrics")
    fabric = Fabric(
        name=name,
        category=category,
        image_path=image_path,
        uploaded_by=current_user.id,
    )
    db.add(fabric)
    db.commit()
    db.refresh(fabric)
    return fabric


@router.delete("/{fabric_id}", dependencies=[Depends(get_current_user)])
def delete_fabric(fabric_id: int, db: Session = Depends(get_db)):
    fabric = db.query(Fabric).filter(Fabric.id == fabric_id).first()
    if not fabric:
        raise HTTPException(status_code=404, detail="Fabric not found")
    db.delete(fabric)
    db.commit()
    return {"ok": True}
