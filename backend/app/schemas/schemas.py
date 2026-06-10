from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime


# ── Auth ──────────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


# ── User ──────────────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str = "staff"


class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ── Fabric ────────────────────────────────────────────────────────────────────

class FabricCreate(BaseModel):
    name: str
    category: str


class FabricOut(BaseModel):
    id: int
    name: str
    category: str
    image_path: str
    uploaded_by: int
    created_at: datetime

    class Config:
        from_attributes = True


# ── Customer Session ──────────────────────────────────────────────────────────

class CustomerSessionCreate(BaseModel):
    customer_name: str
    customer_mobile: str


class CustomerSessionOut(BaseModel):
    id: int
    customer_name: str
    customer_mobile: str
    created_at: datetime

    class Config:
        from_attributes = True


# ── Generation ────────────────────────────────────────────────────────────────

class GenerationCreate(BaseModel):
    fabric_id: int
    customer_session_id: int
    garment_type: str  # shirt | suit | kurta


class GenerationOut(BaseModel):
    id: int
    fabric_id: int
    customer_session_id: int
    garment_type: str
    input_customer_image: str
    generated_image: Optional[str]
    status: str
    created_by: int
    created_at: datetime
    fabric: Optional[FabricOut] = None
    customer_session: Optional[CustomerSessionOut] = None
    created_by_user: Optional[UserOut] = None

    class Config:
        from_attributes = True


TokenResponse.model_rebuild()
