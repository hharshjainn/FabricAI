"""Seed admin and staff users on first run."""
from app.db.database import SessionLocal
from app.models.user import User
from app.core.security import hash_password


def seed():
    db = SessionLocal()
    try:
        if db.query(User).count() > 0:
            return  # Already seeded

        users = [
            User(
                name="Admin User",
                email="admin@swadeshi.com",
                password_hash=hash_password("lalala_swadeshi123"),
                role="admin",
                is_active=True,
            ),
            User(
                name="Staff User",
                email="staff@example.com",
                password_hash=hash_password("dadadadaa_swadeshi123"),
                role="staff",
                is_active=True,
            ),
        ]
        db.add_all(users)
        db.commit()
        print("✅ Seeded admin@example.com and staff@example.com (password: password123)")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
