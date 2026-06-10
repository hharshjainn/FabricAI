from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.db.database import get_db
from app.models.customer_session import CustomerSession
from app.models.user import User
from app.schemas.schemas import CustomerSessionCreate, CustomerSessionOut
from app.core.security import get_current_user

router = APIRouter()


@router.get("/", response_model=List[CustomerSessionOut])
def list_sessions(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return db.query(CustomerSession).order_by(CustomerSession.created_at.desc()).limit(100).all()


@router.post("/", response_model=CustomerSessionOut)
def create_session(
    payload: CustomerSessionCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    session = CustomerSession(
        customer_name=payload.customer_name,
        customer_mobile=payload.customer_mobile,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


@router.get("/{session_id}", response_model=CustomerSessionOut)
def get_session(session_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    session = db.query(CustomerSession).filter(CustomerSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session
