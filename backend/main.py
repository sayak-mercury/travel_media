from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path
from sqlalchemy import text
from database import engine, Base
from middleware import AuthMiddleware
from routers import auth, videos, posts, users, notifications, admin, friends

Base.metadata.create_all(bind=engine)

# Add columns / constraints to existing tables (SQLite doesn't auto-migrate)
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

    # Create post_images table if it doesn't exist yet
    try:
        _conn.execute(text(
            "CREATE TABLE IF NOT EXISTS post_images ("
            "  id INTEGER PRIMARY KEY AUTOINCREMENT, "
            "  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE, "
            "  url VARCHAR(500) NOT NULL, "
            "  position INTEGER NOT NULL DEFAULT 0"
            ")"
        ))
        _conn.commit()
    except Exception:
        pass

    # Rebuild `likes` with a unique constraint if it is still missing one.
    # SQLite does not support ADD CONSTRAINT, so we do a table swap.
    existing_indexes = {
        row[1]
        for row in _conn.execute(text("PRAGMA index_list('likes')")).fetchall()
    }
    if "uq_like" not in existing_indexes:
        # Remove any duplicates (keep the earliest like per user+video pair)
        _conn.execute(text(
            "DELETE FROM likes WHERE id NOT IN ("
            "  SELECT MIN(id) FROM likes GROUP BY video_id, user_id"
            ")"
        ))
        _conn.execute(text(
            "CREATE TABLE likes_new ("
            "  id INTEGER PRIMARY KEY, "
            "  video_id INTEGER NOT NULL REFERENCES videos(id), "
            "  user_id  INTEGER NOT NULL REFERENCES users(id), "
            "  created_at DATETIME DEFAULT (CURRENT_TIMESTAMP), "
            "  UNIQUE (video_id, user_id)"
            ")"
        ))
        _conn.execute(text(
            "INSERT INTO likes_new SELECT id, video_id, user_id, created_at FROM likes"
        ))
        _conn.execute(text("DROP TABLE likes"))
        _conn.execute(text("ALTER TABLE likes_new RENAME TO likes"))
        _conn.commit()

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
