from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.db.database import Base


class Generation(Base):
    __tablename__ = "generations"

    id = Column(Integer, primary_key=True, index=True)
    fabric_id = Column(Integer, ForeignKey("fabrics.id"), nullable=False)
    customer_session_id = Column(Integer, ForeignKey("customer_sessions.id"), nullable=False)
    garment_type = Column(String(100), nullable=False)  # shirt | suit | kurta
    input_customer_image = Column(String(500), nullable=False)
    generated_image = Column(String(500), nullable=True)  # null while processing
    status = Column(String(50), default="pending")  # pending | processing | completed | failed
    celery_task_id = Column(String(255), nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    fabric = relationship("Fabric", back_populates="generations")
    customer_session = relationship("CustomerSession", back_populates="generations")
    created_by_user = relationship("User", back_populates="generations")
