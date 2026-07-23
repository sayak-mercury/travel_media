from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from models.enums import CategoryEnum, VisibilityEnum
from .base import _Base
from .auth import UserPublicOut


class VideoCreate(BaseModel):
    title: str
    description: Optional[str] = None
    thumbnail_url: Optional[str] = None
    video_url: Optional[str] = None
    youtube_id: Optional[str] = None
    duration: Optional[str] = None
    category: CategoryEnum = CategoryEnum.travel
    tags: Optional[str] = None
    location: Optional[str] = None
    is_featured: bool = False
    is_published: bool = True
    visibility: VisibilityEnum = VisibilityEnum.public


class VideoUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    thumbnail_url: Optional[str] = None
    video_url: Optional[str] = None
    youtube_id: Optional[str] = None
    duration: Optional[str] = None
    category: Optional[CategoryEnum] = None
    tags: Optional[str] = None
    location: Optional[str] = None
    is_featured: Optional[bool] = None
    is_published: Optional[bool] = None
    visibility: Optional[VisibilityEnum] = None


class VideoOut(_Base):
    id: int
    title: str
    description: Optional[str]
    thumbnail_url: Optional[str]
    video_url: Optional[str]
    youtube_id: Optional[str]
    duration: Optional[str]
    category: str
    tags: Optional[str]
    views: int
    is_featured: bool
    is_published: bool
    visibility: str
    moderation_status: str
    location: Optional[str]
    author_id: int
    author: UserPublicOut
    like_count: int = 0
    comment_count: int = 0
    created_at: datetime


class VideoListOut(_Base):
    id: int
    title: str
    description: Optional[str]
    thumbnail_url: Optional[str]
    youtube_id: Optional[str]
    duration: Optional[str]
    category: str
    tags: Optional[str]
    views: int
    is_featured: bool
    visibility: str
    moderation_status: str
    location: Optional[str]
    author: UserPublicOut
    like_count: int = 0
    comment_count: int = 0
    created_at: datetime


class CommentCreate(BaseModel):
    content: str


class CommentOut(_Base):
    id: int
    content: str
    video_id: int
    author: UserPublicOut
    created_at: datetime


class PaginatedVideos(BaseModel):
    items: List[VideoListOut]
    total: int
    page: int
    pages: int
    per_page: int


class StatsOut(BaseModel):
    total_videos: int
    total_users: int
    total_views: int
    total_comments: int
    total_likes: int
