# Fabric AI — Retail Visualization MVP

AI-powered garment visualization for retail fabric stores.
Staff upload a fabric image + customer photo → AI generates a realistic try-on.

## Quick Start

```bash
# 1. Clone and enter directory
cd fabric-ai

# 2. Copy env file
cp .env.example .env

# 3. Build and start all services
docker-compose up --build
```

Open http://localhost:3000

### Default credentials
| Role  | Email                | Password    |
|-------|----------------------|-------------|
| Admin | admin@example.com    | password123 |
| Staff | staff@example.com    | password123 |

---

## Architecture

```
frontend (React/Vite)  →  backend (FastAPI)  →  PostgreSQL
                                ↓
                          Celery worker
                                ↓
                          ai_service.py   ←── swap in CatVTON / IDM-VTON here
                                ↓
                          MinIO / local storage
```

## Upgrading the AI model

The placeholder in `backend/app/services/ai_service.py` uses PIL compositing.
To integrate CatVTON or IDM-VTON:

1. Add model weights to the worker container
2. Replace `_placeholder_generate()` in `ai_service.py` with real inference
3. The Celery pipeline, DB status tracking, and polling UI are unchanged

## API

Interactive docs: http://localhost:8000/docs

### Endpoints
- `POST /api/auth/login` — get JWT token
- `GET  /api/auth/me` — current user
- `GET/POST /api/fabrics` — fabric catalog
- `GET/POST /api/sessions` — customer sessions
- `GET/POST /api/generations` — create + poll generations
- `GET/POST/PATCH/DELETE /api/users` — user management (admin)

## Local development (without Docker)

```bash
# Backend
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
python -m app.db.seed
uvicorn app.main:app --reload

# Celery worker (separate terminal)
celery -A app.workers.celery_app worker --loglevel=info

# Frontend
cd frontend
npm install
npm run dev
```
