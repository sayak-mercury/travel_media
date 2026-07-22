from sqlalchemy.orm import Session
import models


def create_notification(
    db: Session,
    *,
    user_id: int,
    actor_id: int,
    type: models.NotificationTypeEnum,
    message: str,
    video_id: int = None,
    post_id: int = None,
):
    """Add a Notification row to the session (caller must commit)."""
    if user_id == actor_id:
        return
    db.add(models.Notification(
        user_id=user_id,
        actor_id=actor_id,
        type=type,
        message=message,
        video_id=video_id,
        post_id=post_id,
    ))
