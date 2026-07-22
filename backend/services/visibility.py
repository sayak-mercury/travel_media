from sqlalchemy.orm import Session
from sqlalchemy import or_, and_
from fastapi import HTTPException
import models


def get_friend_ids(db: Session, user_id: int) -> set:
    """Return the set of accepted friend user IDs plus the user themselves."""
    friendships = db.query(models.Friendship).filter(
        models.Friendship.status == models.FriendshipStatusEnum.accepted,
        or_(
            models.Friendship.requester_id == user_id,
            models.Friendship.addressee_id == user_id,
        ),
    ).all()
    ids = set()
    for f in friendships:
        ids.add(f.addressee_id if f.requester_id == user_id else f.requester_id)
    ids.add(user_id)
    return ids


def apply_visibility_filter(q, model, current_user, db: Session):
    """Filter a SQLAlchemy query by the authenticated user's visibility access."""
    if current_user:
        friend_ids = get_friend_ids(db, current_user.id)
        followee_ids = db.query(models.Follow.followee_id).filter(
            models.Follow.follower_id == current_user.id
        ).scalar_subquery()
        return q.filter(
            or_(
                model.visibility == models.VisibilityEnum.public,
                model.author_id == current_user.id,
                and_(
                    model.visibility == models.VisibilityEnum.community,
                    or_(
                        model.author_id.in_(friend_ids),
                        model.author_id.in_(followee_ids),
                    ),
                ),
                and_(
                    model.visibility == models.VisibilityEnum.close_friends,
                    model.author_id.in_(friend_ids),
                ),
            )
        )
    return q.filter(model.visibility == models.VisibilityEnum.public)


def check_visibility(item, current_user, db: Session):
    """Raise 403 if the current user cannot view the given item."""
    if item.visibility == models.VisibilityEnum.public:
        return
    if not current_user:
        raise HTTPException(403, "This content requires an account to view")
    if current_user.id == item.author_id or current_user.is_admin:
        return

    requester_filter = and_(
        models.Friendship.requester_id == current_user.id,
        models.Friendship.addressee_id == item.author_id,
    )
    addressee_filter = and_(
        models.Friendship.requester_id == item.author_id,
        models.Friendship.addressee_id == current_user.id,
    )

    if item.visibility == models.VisibilityEnum.community:
        is_following = db.query(models.Follow).filter(
            models.Follow.follower_id == current_user.id,
            models.Follow.followee_id == item.author_id,
        ).first()
        if is_following:
            return
        friendship = db.query(models.Friendship).filter(
            models.Friendship.status == models.FriendshipStatusEnum.accepted,
            or_(requester_filter, addressee_filter),
        ).first()
        if not friendship:
            raise HTTPException(403, "This content is only visible to community members")
        return

    # close_friends
    friendship = db.query(models.Friendship).filter(
        models.Friendship.status == models.FriendshipStatusEnum.accepted,
        or_(requester_filter, addressee_filter),
    ).first()
    if not friendship:
        raise HTTPException(403, "This content is only visible to close friends")
