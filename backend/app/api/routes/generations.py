from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session, joinedload
from typing import List

from app.db.database import get_db
from app.models.generation import Generation
from app.models.fabric import Fabric
from app.models.customer_session import CustomerSession
from app.models.user import User
from app.schemas.schemas import GenerationOut
from app.core.security import get_current_user
from app.services.storage import save_upload
from app.workers.celery_app import generate_tryon_task

router = APIRouter()

ALLOWED_GARMENTS = {"shirt", "suit", "kurta"}
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}


@router.post("/", response_model=GenerationOut)
async def create_generation(
    fabric_id: int = Form(...),
    customer_session_id: int = Form(...),
    garment_type: str = Form(...),
    customer_image: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if garment_type not in ALLOWED_GARMENTS:
        raise HTTPException(status_code=400, detail=f"garment_type must be one of {ALLOWED_GARMENTS}")
    if customer_image.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail="Only JPEG/PNG/WebP allowed")

    fabric = db.query(Fabric).filter(Fabric.id == fabric_id).first()
    if not fabric:
        raise HTTPException(status_code=404, detail="Fabric not found")

    session = db.query(CustomerSession).filter(CustomerSession.id == customer_session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Customer session not found")

    # Save customer image
    customer_image_path = await save_upload(customer_image, subdir="customers")

    gen = Generation(
        fabric_id=fabric_id,
        customer_session_id=customer_session_id,
        garment_type=garment_type,
        input_customer_image=customer_image_path,
        status="pending",
        created_by=current_user.id,
    )
    db.add(gen)
    db.commit()
    db.refresh(gen)

    # Dispatch to Celery
    task = generate_tryon_task.delay(
        gen.id,
        customer_image_path,
        fabric.image_path,
        garment_type,
    )
    gen.celery_task_id = task.id
    db.commit()
    db.refresh(gen)

    return _load_generation(db, gen.id)


@router.get("/", response_model=List[GenerationOut])
def list_generations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Generation).options(
        joinedload(Generation.fabric),
        joinedload(Generation.customer_session),
        joinedload(Generation.created_by_user),
    )
    # Staff see only their own; admins see all
    if current_user.role != "admin":
        query = query.filter(Generation.created_by == current_user.id)

    return query.order_by(Generation.created_at.desc()).limit(200).all()


@router.get("/{generation_id}", response_model=GenerationOut)
def get_generation(
    generation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    gen = _load_generation(db, generation_id)
    if not gen:
        raise HTTPException(status_code=404, detail="Generation not found")
    if current_user.role != "admin" and gen.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    return gen


def _load_generation(db: Session, generation_id: int):
    return (
        db.query(Generation)
        .options(
            joinedload(Generation.fabric),
            joinedload(Generation.customer_session),
            joinedload(Generation.created_by_user),
        )
        .filter(Generation.id == generation_id)
        .first()
    )
