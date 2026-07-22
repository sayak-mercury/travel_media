from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import desc
from database import get_db
import models, schemas
from auth import hash_password, verify_password, create_access_token, require_user
from services import save_image, enrich_video, enrich_post

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=schemas.Token, status_code=status.HTTP_201_CREATED)
def register(body: schemas.UserCreate, db: Session = Depends(get_db)):
    if db.query(models.User).filter(models.User.email == body.email).first():
        raise HTTPException(400, "Email already registered")
    if db.query(models.User).filter(models.User.username == body.username).first():
        raise HTTPException(400, "Username already taken")
    user = models.User(
        username=body.username,
        email=body.email,
        hashed_password=hash_password(body.password),
        full_name=body.full_name,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token({"sub": str(user.id)})
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.post("/login", response_model=schemas.Token)
def login(body: schemas.UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == body.username).first()
    if not user or not verify_password(body.password, user.hashed_password):
        raise HTTPException(401, "Invalid credentials")
    token = create_access_token({"sub": str(user.id)})
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.get("/me", response_model=schemas.UserOut)
def me(current_user=Depends(require_user)):
    return current_user


@router.patch("/me", response_model=schemas.UserOut)
def update_me(
    body: schemas.UserUpdate,
    current_user=Depends(require_user),
    db: Session = Depends(get_db),
):
    user = db.get(models.User, current_user.id)
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(user, k, v)
    db.commit()
    db.refresh(user)
    return user


@router.post("/me/password")
def change_password(
    body: schemas.PasswordChange,
    current_user=Depends(require_user),
    db: Session = Depends(get_db),
):
    if not verify_password(body.current_password, current_user.hashed_password):
        raise HTTPException(400, "Current password is incorrect")
    user = db.get(models.User, current_user.id)
    user.hashed_password = hash_password(body.new_password)
    db.commit()
    return {"ok": True}


@router.post("/me/avatar", response_model=schemas.UserOut)
async def upload_avatar(
    file: UploadFile = File(...),
    current_user=Depends(require_user),
    db: Session = Depends(get_db),
):
    url = await save_image(file, "avatars")
    user = db.get(models.User, current_user.id)
    user.avatar_url = url
    db.commit()
    db.refresh(user)
    return user


@router.get("/me/videos", response_model=schemas.PaginatedVideos)
def my_videos(
    page: int = 1,
    per_page: int = 12,
    current_user=Depends(require_user),
    db: Session = Depends(get_db),
):
    q = db.query(models.Video).filter(models.Video.author_id == current_user.id)
    total = q.count()
    videos = q.order_by(desc(models.Video.created_at)).offset((page - 1) * per_page).limit(per_page).all()
    return {
        "items": [enrich_video(v) for v in videos],
        "total": total,
        "page": page,
        "pages": max(1, -(-total // per_page)),
        "per_page": per_page,
    }


@router.get("/me/posts", response_model=schemas.PaginatedPosts)
def my_posts(
    page: int = 1,
    per_page: int = 12,
    current_user=Depends(require_user),
    db: Session = Depends(get_db),
):
    q = db.query(models.Post).filter(models.Post.author_id == current_user.id)
    total = q.count()
    posts = q.order_by(desc(models.Post.created_at)).offset((page - 1) * per_page).limit(per_page).all()
    return {
        "items": [enrich_post(p) for p in posts],
        "total": total,
        "page": page,
        "pages": max(1, -(-total // per_page)),
        "per_page": per_page,
    }


@router.get("/me/bookmarks", response_model=schemas.PaginatedVideos)
def my_bookmarks(
    page: int = 1,
    per_page: int = 12,
    current_user=Depends(require_user),
    db: Session = Depends(get_db),
):
    q = (
        db.query(models.Video)
        .join(models.Bookmark, models.Bookmark.video_id == models.Video.id)
        .filter(models.Bookmark.user_id == current_user.id)
    )
    total = q.count()
    videos = q.order_by(desc(models.Bookmark.created_at)).offset((page - 1) * per_page).limit(per_page).all()
    return {
        "items": [enrich_video(v) for v in videos],
        "total": total,
        "page": page,
        "pages": max(1, -(-total // per_page)),
        "per_page": per_page,
    }
