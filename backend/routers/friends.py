from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List
from database import get_db
import models, schemas
from auth import require_user, get_current_user

router = APIRouter(prefix="/api/friends", tags=["friends"])


def _get_friendship(db: Session, user_a_id: int, user_b_id: int):
    """Find a Friendship row in either direction between two users."""
    return db.query(models.Friendship).filter(
        or_(
            (models.Friendship.requester_id == user_a_id) & (models.Friendship.addressee_id == user_b_id),
            (models.Friendship.requester_id == user_b_id) & (models.Friendship.addressee_id == user_a_id),
        )
    ).first()


@router.post("/request/{username}", response_model=schemas.FriendshipOut, status_code=201)
def send_friend_request(
    username: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    if username == current_user.username:
        raise HTTPException(400, "Cannot send a friend request to yourself")
    target = db.query(models.User).filter(models.User.username == username).first()
    if not target:
        raise HTTPException(404, "User not found")
    existing = _get_friendship(db, current_user.id, target.id)
    if existing:
        if existing.status == models.FriendshipStatusEnum.accepted:
            raise HTTPException(400, "Already friends")
        elif existing.status == models.FriendshipStatusEnum.pending:
            raise HTTPException(400, "Friend request already pending")
        else:
            raise HTTPException(400, "A previous friend request was rejected")
    friendship = models.Friendship(
        requester_id=current_user.id,
        addressee_id=target.id,
        status=models.FriendshipStatusEnum.pending,
    )
    db.add(friendship)
    db.add(models.Notification(
        user_id=target.id,
        actor_id=current_user.id,
        type=models.NotificationTypeEnum.friend_request,
        message=f"{current_user.username} sent you a friend request",
    ))
    db.commit()
    db.refresh(friendship)
    return friendship


@router.get("/requests", response_model=List[schemas.FriendshipOut])
def get_pending_requests(
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    """Pending friend requests received by the current user."""
    return (
        db.query(models.Friendship)
        .filter(
            models.Friendship.addressee_id == current_user.id,
            models.Friendship.status == models.FriendshipStatusEnum.pending,
        )
        .all()
    )


@router.get("/sent", response_model=List[schemas.FriendshipOut])
def get_sent_requests(
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    """Friend requests sent by the current user."""
    return (
        db.query(models.Friendship)
        .filter(models.Friendship.requester_id == current_user.id)
        .all()
    )


@router.post("/accept/{request_id}", response_model=schemas.FriendshipOut)
def accept_friend_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    friendship = db.query(models.Friendship).filter(models.Friendship.id == request_id).first()
    if not friendship:
        raise HTTPException(404, "Friend request not found")
    if friendship.addressee_id != current_user.id:
        raise HTTPException(403, "Not authorized to accept this request")
    if friendship.status != models.FriendshipStatusEnum.pending:
        raise HTTPException(400, "Request is not in a pending state")
    friendship.status = models.FriendshipStatusEnum.accepted
    db.add(models.Notification(
        user_id=friendship.requester_id,
        actor_id=current_user.id,
        type=models.NotificationTypeEnum.friend_accept,
        message=f"{current_user.username} accepted your friend request",
    ))
    db.commit()
    db.refresh(friendship)
    return friendship


@router.post("/reject/{request_id}", response_model=schemas.FriendshipOut)
def reject_friend_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    friendship = db.query(models.Friendship).filter(models.Friendship.id == request_id).first()
    if not friendship:
        raise HTTPException(404, "Friend request not found")
    if friendship.addressee_id != current_user.id:
        raise HTTPException(403, "Not authorized to reject this request")
    if friendship.status != models.FriendshipStatusEnum.pending:
        raise HTTPException(400, "Request is not in a pending state")
    friendship.status = models.FriendshipStatusEnum.rejected
    db.commit()
    db.refresh(friendship)
    return friendship


@router.delete("/{username}", status_code=204)
def unfriend(
    username: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    target = db.query(models.User).filter(models.User.username == username).first()
    if not target:
        raise HTTPException(404, "User not found")
    friendship = _get_friendship(db, current_user.id, target.id)
    if not friendship:
        raise HTTPException(404, "No friendship found with that user")
    db.delete(friendship)
    db.commit()


@router.get("", response_model=List[schemas.UserPublicOut])
def list_friends(
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    """Return all accepted friends of the current user."""
    friendships = (
        db.query(models.Friendship)
        .filter(
            models.Friendship.status == models.FriendshipStatusEnum.accepted,
            or_(
                models.Friendship.requester_id == current_user.id,
                models.Friendship.addressee_id == current_user.id,
            ),
        )
        .all()
    )
    friends = []
    for f in friendships:
        if f.requester_id == current_user.id:
            friends.append(f.addressee)
        else:
            friends.append(f.requester)
    return friends


@router.get("/search", response_model=List[schemas.UserSearchOut])
def search_users(
    q: str = Query(..., min_length=1),
    db: Session = Depends(get_db),
    current_user=Depends(require_user),
):
    """Search users by username or name, returning each with their friendship status."""
    term = f"%{q}%"
    users = (
        db.query(models.User)
        .filter(
            models.User.id != current_user.id,
            models.User.is_active == True,
            or_(
                models.User.username.ilike(term),
                models.User.full_name.ilike(term),
            ),
        )
        .limit(20)
        .all()
    )

    def _status(user: models.User) -> str:
        f = _get_friendship(db, current_user.id, user.id)
        if not f:
            return "none"
        if f.status == models.FriendshipStatusEnum.accepted:
            return "friends"
        if f.status == models.FriendshipStatusEnum.pending:
            return "pending_sent" if f.requester_id == current_user.id else "pending_received"
        return "none"

    results = []
    for u in users:
        d = {c.name: getattr(u, c.name) for c in u.__table__.columns}
        d["friend_status"] = _status(u)
        results.append(d)
    return results


@router.get("/status/{username}", response_model=schemas.FriendStatusOut)
def get_friendship_status(
    username: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Get friendship status between the current user and the target user."""
    target = db.query(models.User).filter(models.User.username == username).first()
    if not target:
        raise HTTPException(404, "User not found")
    if not current_user:
        return {"status": "none"}
    friendship = _get_friendship(db, current_user.id, target.id)
    if not friendship:
        return {"status": "none"}
    if friendship.status == models.FriendshipStatusEnum.accepted:
        return {"status": "friends"}
    if friendship.status == models.FriendshipStatusEnum.pending:
        if friendship.requester_id == current_user.id:
            return {"status": "pending_sent"}
        return {"status": "pending_received"}
    return {"status": "none"}
