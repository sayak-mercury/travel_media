from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import func, or_, and_, desc
from typing import Optional, List
from database import get_db
import models, schemas
from auth import require_user, require_admin, get_current_user
from services import apply_visibility_filter, check_visibility, create_notification, save_image, enrich_video

router = APIRouter(prefix="/api/videos", tags=["videos"])

_APPROVED = models.ModerationStatusEnum.approved
_PENDING = models.ModerationStatusEnum.pending


@router.get("", response_model=schemas.PaginatedVideos)
def list_videos(
    page: int = Query(1, ge=1),
    per_page: int = Query(12, ge=1, le=50),
    category: Optional[str] = None,
    search: Optional[str] = None,
    featured: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    approved_and_published = and_(
        models.Video.is_published == True,
        models.Video.moderation_status == _APPROVED,
    )
    if current_user:
        q = db.query(models.Video).filter(
            or_(approved_and_published, models.Video.author_id == current_user.id)
        )
    else:
        q = db.query(models.Video).filter(approved_and_published)
    q = apply_visibility_filter(q, models.Video, current_user, db)
    if category:
        q = q.filter(models.Video.category == category)
    if search:
        q = q.filter(
            or_(
                models.Video.title.ilike(f"%{search}%"),
                models.Video.description.ilike(f"%{search}%"),
                models.Video.tags.ilike(f"%{search}%"),
                models.Video.location.ilike(f"%{search}%"),
            )
        )
    if featured is not None:
        q = q.filter(models.Video.is_featured == featured)

    total = q.count()
    videos = q.order_by(desc(models.Video.created_at)).offset((page - 1) * per_page).limit(per_page).all()
    return {
        "items": [enrich_video(v) for v in videos],
        "total": total,
        "page": page,
        "pages": max(1, -(-total // per_page)),
        "per_page": per_page,
    }


@router.get("/featured", response_model=List[schemas.VideoListOut])
def get_featured(db: Session = Depends(get_db)):
    videos = (
        db.query(models.Video)
        .filter(
            models.Video.is_featured == True,
            models.Video.is_published == True,
            models.Video.visibility == models.VisibilityEnum.public,
            models.Video.moderation_status == _APPROVED,
        )
        .order_by(desc(models.Video.created_at))
        .limit(6)
        .all()
    )
    return [enrich_video(v) for v in videos]


@router.get("/stats", response_model=schemas.StatsOut)
def get_stats(db: Session = Depends(get_db)):
    return {
        "total_videos": db.query(models.Video).filter(models.Video.is_published == True).count(),
        "total_users": db.query(models.User).count(),
        "total_views": db.query(func.sum(models.Video.views)).scalar() or 0,
        "total_comments": db.query(models.Comment).count(),
        "total_likes": db.query(models.Like).count(),
    }


@router.get("/{video_id}", response_model=schemas.VideoOut)
def get_video(
    video_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(404, "Video not found")
    is_author = current_user and current_user.id == video.author_id
    is_admin = current_user and current_user.is_admin
    if not video.is_published and not is_author and not is_admin:
        raise HTTPException(404, "Video not found")
    if video.moderation_status == models.ModerationStatusEnum.rejected and not is_author and not is_admin:
        raise HTTPException(404, "Video not found")
    check_visibility(video, current_user, db)
    video.views += 1
    db.commit()
    db.refresh(video)
    return enrich_video(video)


@router.post("", response_model=schemas.VideoOut, status_code=201)
def create_video(
    body: schemas.VideoCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    data = body.model_dump()
    if not current_user.is_admin:
        data["is_published"] = False
        data["moderation_status"] = _PENDING
    video = models.Video(**data, author_id=current_user.id)
    db.add(video)
    db.commit()
    db.refresh(video)
    return enrich_video(video)


@router.patch("/{video_id}", response_model=schemas.VideoOut)
def update_video(
    video_id: int,
    body: schemas.VideoUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(404, "Video not found")
    if video.author_id != current_user.id and not current_user.is_admin:
        raise HTTPException(403, "Forbidden")
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(video, k, v)
    db.commit()
    db.refresh(video)
    return enrich_video(video)


@router.delete("/{video_id}", status_code=204)
def delete_video(
    video_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(404, "Video not found")
    if video.author_id != current_user.id and not current_user.is_admin:
        raise HTTPException(403, "Forbidden")
    db.delete(video)
    db.commit()


# ── Like / Unlike ─────────────────────────────────────────────────────────────

@router.post("/{video_id}/like")
def like_video(
    video_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(404, "Video not found")
    existing = db.query(models.Like).filter(
        models.Like.video_id == video_id, models.Like.user_id == current_user.id
    ).first()
    if existing:
        db.delete(existing)
        db.commit()
        return {"liked": False, "like_count": len(video.likes) - 1}
    db.add(models.Like(video_id=video_id, user_id=current_user.id))
    create_notification(
        db,
        user_id=video.author_id,
        actor_id=current_user.id,
        type=models.NotificationTypeEnum.like,
        message=f"{current_user.username} liked your video \"{video.title}\"",
        video_id=video_id,
    )
    db.commit()
    db.refresh(video)
    return {"liked": True, "like_count": len(video.likes)}


@router.get("/{video_id}/liked")
def check_liked(
    video_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if not current_user:
        return {"liked": False}
    liked = db.query(models.Like).filter(
        models.Like.video_id == video_id, models.Like.user_id == current_user.id
    ).first()
    return {"liked": bool(liked)}


# ── Bookmark ──────────────────────────────────────────────────────────────────

@router.post("/{video_id}/bookmark")
def toggle_bookmark(
    video_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(404, "Video not found")
    existing = db.query(models.Bookmark).filter(
        models.Bookmark.video_id == video_id, models.Bookmark.user_id == current_user.id
    ).first()
    if existing:
        db.delete(existing)
        db.commit()
        return {"bookmarked": False}
    db.add(models.Bookmark(video_id=video_id, user_id=current_user.id))
    db.commit()
    return {"bookmarked": True}


@router.get("/{video_id}/bookmarked")
def check_bookmarked(
    video_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if not current_user:
        return {"bookmarked": False}
    bookmarked = db.query(models.Bookmark).filter(
        models.Bookmark.video_id == video_id, models.Bookmark.user_id == current_user.id
    ).first()
    return {"bookmarked": bool(bookmarked)}


# ── Comments ──────────────────────────────────────────────────────────────────

@router.get("/{video_id}/comments", response_model=List[schemas.CommentOut])
def get_comments(video_id: int, db: Session = Depends(get_db)):
    return (
        db.query(models.Comment)
        .filter(models.Comment.video_id == video_id)
        .order_by(models.Comment.created_at)
        .all()
    )


@router.post("/{video_id}/comments", response_model=schemas.CommentOut, status_code=201)
def add_comment(
    video_id: int,
    body: schemas.CommentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(404, "Video not found")
    comment = models.Comment(content=body.content, video_id=video_id, author_id=current_user.id)
    db.add(comment)
    create_notification(
        db,
        user_id=video.author_id,
        actor_id=current_user.id,
        type=models.NotificationTypeEnum.comment,
        message=f"{current_user.username} commented on your video \"{video.title}\"",
        video_id=video_id,
    )
    db.commit()
    db.refresh(comment)
    return comment


@router.delete("/{video_id}/comments/{comment_id}", status_code=204)
def delete_comment(
    video_id: int,
    comment_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    comment = db.query(models.Comment).filter(
        models.Comment.id == comment_id, models.Comment.video_id == video_id
    ).first()
    if not comment:
        raise HTTPException(404, "Comment not found")
    if comment.author_id != current_user.id and not current_user.is_admin:
        raise HTTPException(403, "Forbidden")
    db.delete(comment)
    db.commit()


# ── File Upload ───────────────────────────────────────────────────────────────

@router.post("/upload/thumbnail")
async def upload_thumbnail(
    file: UploadFile = File(...),
    current_user=Depends(require_user),
):
    url = await save_image(file, "thumbnails")
    return {"url": url}
