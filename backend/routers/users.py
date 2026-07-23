from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List
from database import get_db
import models, schemas
from auth import require_user, get_current_user
from services import enrich_video, enrich_post

router = APIRouter(prefix="/api/users", tags=["users"])


def _get_user_or_404(username: str, db: Session) -> models.User:
    user = db.query(models.User).filter(models.User.username == username).first()
    if not user:
        raise HTTPException(404, "User not found")
    return user


@router.get("/{username}", response_model=schemas.UserProfileOut)
def get_user_profile(
    username: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    user = _get_user_or_404(username, db)
    is_following = False
    if current_user:
        is_following = bool(
            db.query(models.Follow).filter(
                models.Follow.follower_id == current_user.id,
                models.Follow.followee_id == user.id,
            ).first()
        )
    return {
        "id": user.id,
        "username": user.username,
        "full_name": user.full_name,
        "avatar_url": user.avatar_url,
        "bio": user.bio,
        "created_at": user.created_at,
        "follower_count": len(user.follows_received),
        "following_count": len(user.follows_given),
        "video_count": db.query(models.Video).filter(
            models.Video.author_id == user.id,
            models.Video.is_published == True,
        ).count(),
        "post_count": db.query(models.Post).filter(
            models.Post.author_id == user.id,
            models.Post.is_published == True,
        ).count(),
        "is_following": is_following,
    }


@router.get("/{username}/videos", response_model=schemas.PaginatedVideos)
def get_user_videos(
    username: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(12, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    user = _get_user_or_404(username, db)
    is_own = current_user and current_user.id == user.id
    q = db.query(models.Video).filter(models.Video.author_id == user.id)
    if not is_own:
        q = q.filter(
            models.Video.is_published == True,
            models.Video.moderation_status == models.ModerationStatusEnum.approved,
        )
    total = q.count()
    videos = q.order_by(desc(models.Video.created_at)).offset((page - 1) * per_page).limit(per_page).all()
    return {
        "items": [enrich_video(v) for v in videos],
        "total": total,
        "page": page,
        "pages": max(1, -(-total // per_page)),
        "per_page": per_page,
    }


@router.post("/{username}/follow")
def toggle_follow(
    username: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    target = _get_user_or_404(username, db)
    if target.id == current_user.id:
        raise HTTPException(400, "Cannot follow yourself")

    existing = db.query(models.Follow).filter(
        models.Follow.follower_id == current_user.id,
        models.Follow.followee_id == target.id,
    ).first()

    if existing:
        db.delete(existing)
        db.commit()
        return {"is_following": False, "follower_count": len(target.follows_received) - 1}

    db.add(models.Follow(follower_id=current_user.id, followee_id=target.id))
    db.add(models.Notification(
        user_id=target.id,
        actor_id=current_user.id,
        type=models.NotificationTypeEnum.follow,
        message=f"{current_user.username} started following you",
    ))
    db.commit()
    db.refresh(target)
    return {"is_following": True, "follower_count": len(target.follows_received)}


@router.get("/{username}/posts", response_model=schemas.PaginatedPosts)
def get_user_posts(
    username: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(12, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    user = _get_user_or_404(username, db)
    is_own = current_user and current_user.id == user.id
    q = db.query(models.Post).filter(models.Post.author_id == user.id)
    if not is_own:
        q = q.filter(
            models.Post.is_published == True,
            models.Post.moderation_status == models.ModerationStatusEnum.approved,
        )
    total = q.count()
    posts = q.order_by(desc(models.Post.created_at)).offset((page - 1) * per_page).limit(per_page).all()
    return {
        "items": [enrich_post(p) for p in posts],
        "total": total,
        "page": page,
        "pages": max(1, -(-total // per_page)),
        "per_page": per_page,
    }


@router.get("/{username}/followers", response_model=List[schemas.UserPublicOut])
def get_followers(username: str, db: Session = Depends(get_db)):
    user = _get_user_or_404(username, db)
    return [f.follower for f in user.follows_received]


@router.get("/{username}/following", response_model=List[schemas.UserPublicOut])
def get_following(username: str, db: Session = Depends(get_db)):
    user = _get_user_or_404(username, db)
    return [f.followee for f in user.follows_given]
