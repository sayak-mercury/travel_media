from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from .base import _Base
from .auth import UserPublicOut


class NotificationOut(_Base):
    id: int
    type: str
    message: Optional[str]
    is_read: bool
    video_id: Optional[int]
    post_id: Optional[int]
    actor: Optional[UserPublicOut]
    created_at: datetime


class FriendshipOut(_Base):
    id: int
    requester_id: int
    addressee_id: int
    status: str
    requester: UserPublicOut
    addressee: UserPublicOut
    created_at: datetime


class FriendStatusOut(BaseModel):
    status: str  # "none" | "pending_sent" | "pending_received" | "friends"


class UserSearchOut(UserPublicOut):
    friend_status: str = "none"  # "none" | "pending_sent" | "pending_received" | "friends"
