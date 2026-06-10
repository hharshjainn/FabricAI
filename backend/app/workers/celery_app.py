from celery import Celery
from app.core.config import settings

celery_app = Celery(
    "fabric_ai",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="UTC",
    task_track_started=True,
)


@celery_app.task(bind=True, name="generate_tryon")
def generate_tryon_task(self, generation_id: int, customer_image: str, fabric_image: str, garment_type: str):
    """
    Background task: runs AI inference and updates Generation record.
    """
    from app.db.database import SessionLocal
    from app.models.generation import Generation
    from app.services.ai_service import generate_tryon

    db = SessionLocal()
    try:
        gen = db.query(Generation).filter(Generation.id == generation_id).first()
        if not gen:
            return

        gen.status = "processing"
        db.commit()

        output_path = generate_tryon(customer_image, fabric_image, garment_type)

        gen.generated_image = output_path
        gen.status = "completed"
        db.commit()

    except Exception as exc:
        db.rollback()
        gen = db.query(Generation).filter(Generation.id == generation_id).first()
        if gen:
            gen.status = "failed"
            db.commit()
        raise self.retry(exc=exc, countdown=5, max_retries=2)
    finally:
        db.close()
