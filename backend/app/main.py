from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.api.routes import auth, users, fabrics, sessions, generations
from app.core.config import settings

app = FastAPI(
    title="Fabric AI Platform",
    version="1.0.0",
    description="Retail fabric visualization MVP",
    redirect_slashes=False,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded files
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(users.router, prefix="/api/users", tags=["users"])
app.include_router(fabrics.router, prefix="/api/fabrics", tags=["fabrics"])
app.include_router(sessions.router, prefix="/api/sessions", tags=["sessions"])
app.include_router(generations.router, prefix="/api/generations", tags=["generations"])


@app.get("/api/health")
def health():
    return {"status": "ok"}
