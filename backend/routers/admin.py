from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, func
from typing import List
from database import get_db
import models, schemas
from auth import require_admin
from services import enrich_video, enrich_post

router = APIRouter(prefix="/api/admin", tags=["admin"])


# ── Users ─────────────────────────────────────────────────────────────────────

@router.get("/users", response_model=List[schemas.UserOut])
def list_users(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    return (
        db.query(models.User)
        .order_by(desc(models.User.created_at))
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )


@router.patch("/users/{user_id}", response_model=schemas.UserOut)
def update_user(
    user_id: int,
    body: schemas.AdminUserUpdate,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found")
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(user, k, v)
    db.commit()
    db.refresh(user)
    return user


@router.delete("/users/{user_id}", status_code=204)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_admin=Depends(require_admin),
):
    if user_id == current_admin.id:
        raise HTTPException(400, "Cannot delete your own account")
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found")
    db.delete(user)
    db.commit()


# ── Videos ────────────────────────────────────────────────────────────────────

@router.get("/videos")
def list_all_videos(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    q = db.query(models.Video)
    total = q.count()
    videos = q.order_by(desc(models.Video.created_at)).offset((page - 1) * per_page).limit(per_page).all()
    return {
        "items": [enrich_video(v) for v in videos],
        "total": total,
        "page": page,
        "pages": max(1, -(-total // per_page)),
        "per_page": per_page,
    }


@router.patch("/videos/{video_id}/feature")
def toggle_feature(
    video_id: int,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(404, "Video not found")
    video.is_featured = not video.is_featured
    db.commit()
    return {"is_featured": video.is_featured}


@router.patch("/videos/{video_id}/publish")
def toggle_publish(
    video_id: int,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(404, "Video not found")
    video.is_published = not video.is_published
    db.commit()
    return {"is_published": video.is_published}


@router.delete("/videos/{video_id}", status_code=204)
def force_delete_video(
    video_id: int,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(404, "Video not found")
    db.delete(video)
    db.commit()


# ── Moderation Queue ──────────────────────────────────────────────────────────

@router.get("/pending")
def get_pending_queue(
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    pending_videos = (
        db.query(models.Video)
        .filter(models.Video.moderation_status == models.ModerationStatusEnum.pending)
        .order_by(desc(models.Video.created_at))
        .all()
    )
    pending_posts = (
        db.query(models.Post)
        .filter(models.Post.moderation_status == models.ModerationStatusEnum.pending)
        .order_by(desc(models.Post.created_at))
        .all()
    )
    return {
        "videos": [enrich_video(v) for v in pending_videos],
        "posts": [enrich_post(p) for p in pending_posts],
    }


@router.patch("/videos/{video_id}/approve")
def approve_video(
    video_id: int,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(404, "Video not found")
    video.moderation_status = models.ModerationStatusEnum.approved
    video.is_published = True
    db.commit()
    return {"id": video.id, "moderation_status": video.moderation_status.value, "is_published": video.is_published}


@router.patch("/videos/{video_id}/reject")
def reject_video(
    video_id: int,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(404, "Video not found")
    video.moderation_status = models.ModerationStatusEnum.rejected
    video.is_published = False
    db.commit()
    return {"id": video.id, "moderation_status": video.moderation_status.value}


@router.patch("/posts/{post_id}/approve")
def approve_post(
    post_id: int,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(404, "Post not found")
    post.moderation_status = models.ModerationStatusEnum.approved
    post.is_published = True
    db.commit()
    return {"id": post.id, "moderation_status": post.moderation_status.value, "is_published": post.is_published}


@router.patch("/posts/{post_id}/reject")
def reject_post(
    post_id: int,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(404, "Post not found")
    post.moderation_status = models.ModerationStatusEnum.rejected
    post.is_published = False
    db.commit()
    return {"id": post.id, "moderation_status": post.moderation_status.value}


# ── Stats ─────────────────────────────────────────────────────────────────────

@router.get("/stats")
def admin_stats(
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    return {
        "total_users": db.query(models.User).count(),
        "active_users": db.query(models.User).filter(models.User.is_active == True).count(),
        "total_videos": db.query(models.Video).count(),
        "published_videos": db.query(models.Video).filter(models.Video.is_published == True).count(),
        "total_views": db.query(func.sum(models.Video.views)).scalar() or 0,
        "total_comments": db.query(models.Comment).count(),
        "total_likes": db.query(models.Like).count(),
        "total_bookmarks": db.query(models.Bookmark).count(),
        "total_follows": db.query(models.Follow).count(),
    }
