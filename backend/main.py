from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path
from sqlalchemy import text
from database import engine, Base
from middleware import AuthMiddleware
from routers import auth, videos, posts, users, notifications, admin, friends

Base.metadata.create_all(bind=engine)

# Add visibility column to existing tables if not present (SQLite doesn't auto-migrate)
with engine.connect() as _conn:
    for _stmt in [
        "ALTER TABLE videos ADD COLUMN visibility VARCHAR(20) NOT NULL DEFAULT 'public'",
        "ALTER TABLE posts ADD COLUMN visibility VARCHAR(20) NOT NULL DEFAULT 'public'",
        "ALTER TABLE notifications ADD COLUMN post_id INTEGER REFERENCES posts(id)",
        "ALTER TABLE videos ADD COLUMN moderation_status VARCHAR(20) NOT NULL DEFAULT 'approved'",
        "ALTER TABLE posts ADD COLUMN moderation_status VARCHAR(20) NOT NULL DEFAULT 'approved'",
    ]:
        try:
            _conn.execute(text(_stmt))
            _conn.commit()
        except Exception:
            pass  # Column already exists

app = FastAPI(
    title="Wanderlust Vlog API",
    description="Travel & Riding Vlog Platform",
    version="1.0.0",
)

app.add_middleware(AuthMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

uploads_path = Path("uploads")
uploads_path.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

app.include_router(auth.router)
app.include_router(videos.router)
app.include_router(posts.router)
app.include_router(users.router)
app.include_router(notifications.router)
app.include_router(admin.router)
app.include_router(friends.router)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "Wanderlust Vlog API"}
