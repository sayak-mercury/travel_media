from sqlalchemy import (
    Column, Integer, String, DateTime, Boolean,
    ForeignKey, Enum as SAEnum, func, UniqueConstraint,
)
from sqlalchemy.orm import relationship
from database import Base
from .enums import NotificationTypeEnum, FriendshipStatusEnum


class Follow(Base):
    __tablename__ = "follows"

    id = Column(Integer, primary_key=True, index=True)
    follower_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    followee_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    follower = relationship("User", foreign_keys=[follower_id], back_populates="follows_given")
    followee = relationship("User", foreign_keys=[followee_id], back_populates="follows_received")

    __table_args__ = (UniqueConstraint("follower_id", "followee_id", name="uq_follow"),)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    actor_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    type = Column(SAEnum(NotificationTypeEnum), nullable=False)
    message = Column(String(500))
    is_read = Column(Boolean, default=False)
    video_id = Column(Integer, ForeignKey("videos.id"), nullable=True)
    post_id = Column(Integer, ForeignKey("posts.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    recipient = relationship("User", foreign_keys=[user_id], back_populates="notifications")
    actor = relationship("User", foreign_keys=[actor_id])
    video = relationship("Video")
    post = relationship("Post")


class Friendship(Base):
    __tablename__ = "friendships"

    id = Column(Integer, primary_key=True, index=True)
    requester_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    addressee_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    status = Column(SAEnum(FriendshipStatusEnum), default=FriendshipStatusEnum.pending, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    requester = relationship("User", foreign_keys=[requester_id], back_populates="friend_requests_sent")
    addressee = relationship("User", foreign_keys=[addressee_id], back_populates="friend_requests_received")

    __table_args__ = (UniqueConstraint("requester_id", "addressee_id", name="uq_friendship"),)
