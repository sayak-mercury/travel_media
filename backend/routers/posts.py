from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, desc
from typing import List, Optional
import re
from database import get_db
import models, schemas
from auth import require_user, get_current_user
from services import (
    apply_visibility_filter, check_visibility, create_notification,
    save_image, enrich_post, calc_read_time,
)

router = APIRouter(prefix="/api/posts", tags=["posts"])

_APPROVED = models.ModerationStatusEnum.approved
_PENDING = models.ModerationStatusEnum.pending


@router.get("", response_model=schemas.PaginatedPosts)
def list_posts(
    page: int = Query(1, ge=1),
    per_page: int = Query(12, ge=1, le=50),
    category: Optional[str] = None,
    search: Optional[str] = None,
    featured: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    approved_and_published = and_(
        models.Post.is_published == True,
        models.Post.moderation_status == _APPROVED,
    )
    if current_user:
        q = db.query(models.Post).filter(
            or_(approved_and_published, models.Post.author_id == current_user.id)
        )
    else:
        q = db.query(models.Post).filter(approved_and_published)
    q = apply_visibility_filter(q, models.Post, current_user, db)
    if category:
        q = q.filter(models.Post.category == category)
    if search:
        q = q.filter(
            or_(
                models.Post.title.ilike(f"%{search}%"),
                models.Post.content.ilike(f"%{search}%"),
                models.Post.tags.ilike(f"%{search}%"),
                models.Post.location.ilike(f"%{search}%"),
            )
        )
    if featured is not None:
        q = q.filter(models.Post.is_featured == featured)

    total = q.count()
    posts = q.order_by(desc(models.Post.created_at)).offset((page - 1) * per_page).limit(per_page).all()
    return {
        "items": [enrich_post(p) for p in posts],
        "total": total,
        "page": page,
        "pages": max(1, -(-total // per_page)),
        "per_page": per_page,
    }


@router.get("/featured", response_model=List[schemas.PostListOut])
def get_featured_posts(db: Session = Depends(get_db)):
    posts = (
        db.query(models.Post)
        .filter(
            models.Post.is_featured == True,
            models.Post.is_published == True,
            models.Post.visibility == models.VisibilityEnum.public,
            models.Post.moderation_status == _APPROVED,
        )
        .order_by(desc(models.Post.created_at))
        .limit(6)
        .all()
    )
    return [enrich_post(p) for p in posts]


@router.get("/community", response_model=schemas.PaginatedPosts)
def community_feed(
    page: int = Query(1, ge=1),
    per_page: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    from services.visibility import get_friend_ids
    friend_ids = get_friend_ids(db, current_user.id)
    friend_ids.discard(current_user.id)  # exclude self for the sort key

    followee_ids = {
        row[0] for row in db.query(models.Follow.followee_id).filter(
            models.Follow.follower_id == current_user.id
        ).all()
    }
    community_ids = friend_ids | followee_ids

    q = db.query(models.Post).filter(
        models.Post.is_published == True,
        models.Post.moderation_status == _APPROVED,
    )
    q = apply_visibility_filter(q, models.Post, current_user, db)
    all_posts = q.order_by(desc(models.Post.created_at)).all()
    all_posts.sort(key=lambda p: 0 if p.author_id in community_ids else 1)

    total = len(all_posts)
    start = (page - 1) * per_page
    return {
        "items": [enrich_post(p) for p in all_posts[start: start + per_page]],
        "total": total,
        "page": page,
        "pages": max(1, -(-total // per_page)),
        "per_page": per_page,
    }


@router.get("/{post_id}", response_model=schemas.PostOut)
def get_post(
    post_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(404, "Post not found")
    is_author = current_user and current_user.id == post.author_id
    is_admin = current_user and current_user.is_admin
    if not post.is_published and not is_author and not is_admin:
        raise HTTPException(404, "Post not found")
    if post.moderation_status == models.ModerationStatusEnum.rejected and not is_author and not is_admin:
        raise HTTPException(404, "Post not found")
    check_visibility(post, current_user, db)
    post.views += 1
    db.commit()
    db.refresh(post)
    return enrich_post(post)


@router.post("", response_model=schemas.PostOut, status_code=201)
def create_post(
    body: schemas.PostCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    data = body.model_dump(exclude={"image_urls"})
    if not current_user.is_admin:
        data["is_published"] = False
        data["moderation_status"] = _PENDING
    post = models.Post(
        **data,
        author_id=current_user.id,
        read_time=calc_read_time(body.content),
    )
    db.add(post)
    db.flush()
    _sync_mentions(db, post, body.content, current_user)
    _sync_images(db, post.id, body.image_urls)
    db.commit()
    db.refresh(post)
    return enrich_post(post)


@router.patch("/{post_id}", response_model=schemas.PostOut)
def update_post(
    post_id: int,
    body: schemas.PostUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(404, "Post not found")
    if post.author_id != current_user.id and not current_user.is_admin:
        raise HTTPException(403, "Forbidden")
    data = body.model_dump(exclude_none=True)
    image_urls = data.pop("image_urls", None)
    if "content" in data:
        data["read_time"] = calc_read_time(data["content"])
    for k, v in data.items():
        setattr(post, k, v)
    if "content" in data:
        db.query(models.PostMention).filter(models.PostMention.post_id == post_id).delete()
        _sync_mentions(db, post, data["content"], current_user)
    if image_urls is not None:
        _sync_images(db, post_id, image_urls)
    db.commit()
    db.refresh(post)
    return enrich_post(post)


@router.delete("/{post_id}", status_code=204)
def delete_post(
    post_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(404, "Post not found")
    if post.author_id != current_user.id and not current_user.is_admin:
        raise HTTPException(403, "Forbidden")
    db.delete(post)
    db.commit()


# ── Like ──────────────────────────────────────────────────────────────────────

@router.post("/{post_id}/like")
def like_post(
    post_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(404, "Post not found")
    existing = db.query(models.PostLike).filter(
        models.PostLike.post_id == post_id,
        models.PostLike.user_id == current_user.id,
    ).first()
    if existing:
        db.delete(existing)
        db.commit()
        return {"liked": False, "like_count": len(post.likes) - 1}
    db.add(models.PostLike(post_id=post_id, user_id=current_user.id))
    create_notification(
        db,
        user_id=post.author_id,
        actor_id=current_user.id,
        type=models.NotificationTypeEnum.like,
        message=f"{current_user.username} liked your post \"{post.title}\"",
        post_id=post_id,
    )
    db.commit()
    db.refresh(post)
    return {"liked": True, "like_count": len(post.likes)}


@router.get("/{post_id}/liked")
def check_liked(
    post_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if not current_user:
        return {"liked": False}
    liked = db.query(models.PostLike).filter(
        models.PostLike.post_id == post_id,
        models.PostLike.user_id == current_user.id,
    ).first()
    return {"liked": bool(liked)}


# ── Comments ──────────────────────────────────────────────────────────────────

@router.get("/{post_id}/comments", response_model=List[schemas.PostCommentOut])
def get_comments(post_id: int, db: Session = Depends(get_db)):
    return (
        db.query(models.PostComment)
        .filter(models.PostComment.post_id == post_id)
        .order_by(models.PostComment.created_at)
        .all()
    )


@router.post("/{post_id}/comments", response_model=schemas.PostCommentOut, status_code=201)
def add_comment(
    post_id: int,
    body: schemas.CommentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(404, "Post not found")
    comment = models.PostComment(
        content=body.content,
        post_id=post_id,
        author_id=current_user.id,
    )
    db.add(comment)
    create_notification(
        db,
        user_id=post.author_id,
        actor_id=current_user.id,
        type=models.NotificationTypeEnum.comment,
        message=f"{current_user.username} commented on your post \"{post.title}\"",
        post_id=post_id,
    )
    db.commit()
    db.refresh(comment)
    return comment


@router.delete("/{post_id}/comments/{comment_id}", status_code=204)
def delete_comment(
    post_id: int,
    comment_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    comment = db.query(models.PostComment).filter(
        models.PostComment.id == comment_id,
        models.PostComment.post_id == post_id,
    ).first()
    if not comment:
        raise HTTPException(404, "Comment not found")
    if comment.author_id != current_user.id and not current_user.is_admin:
        raise HTTPException(403, "Forbidden")
    db.delete(comment)
    db.commit()


# ── Cover image upload ────────────────────────────────────────────────────────

@router.post("/upload/cover")
async def upload_cover(
    file: UploadFile = File(...),
    current_user=Depends(require_user),
):
    url = await save_image(file, "covers")
    return {"url": url}


@router.post("/upload/image")
async def upload_post_image(
    file: UploadFile = File(...),
    current_user=Depends(require_user),
):
    url = await save_image(file, "post_images")
    return {"url": url}


# ── Internal helpers ──────────────────────────────────────────────────────────

def _sync_images(db, post_id: int, image_urls: list):
    """Replace all PostImage rows for a post with the given ordered URL list."""
    db.query(models.PostImage).filter(models.PostImage.post_id == post_id).delete()
    for position, url in enumerate(image_urls):
        db.add(models.PostImage(post_id=post_id, url=url, position=position))


def _sync_mentions(db, post, content: str, current_user):
    """Create PostMention rows and notify mentioned users."""
    for username in set(re.findall(r'@([a-zA-Z0-9_]+)', content)):
        mentioned = db.query(models.User).filter(models.User.username == username).first()
        if mentioned and mentioned.id != current_user.id:
            db.add(models.PostMention(post_id=post.id, user_id=mentioned.id))
            create_notification(
                db,
                user_id=mentioned.id,
                actor_id=current_user.id,
                type=models.NotificationTypeEnum.mention,
                message=f"{current_user.username} mentioned you in \"{post.title}\"",
                post_id=post.id,
            )
