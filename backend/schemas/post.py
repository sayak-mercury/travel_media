from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from models.enums import CategoryEnum, VisibilityEnum
from .base import _Base
from .auth import UserPublicOut


class PostCreate(BaseModel):
    title: str
    content: str
    cover_image_url: Optional[str] = None
    category: CategoryEnum = CategoryEnum.travel
    tags: Optional[str] = None
    location: Optional[str] = None
    is_published: bool = True
    is_featured: bool = False
    visibility: VisibilityEnum = VisibilityEnum.public
    image_urls: List[str] = []


class PostUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    cover_image_url: Optional[str] = None
    category: Optional[CategoryEnum] = None
    tags: Optional[str] = None
    location: Optional[str] = None
    is_published: Optional[bool] = None
    is_featured: Optional[bool] = None
    visibility: Optional[VisibilityEnum] = None
    image_urls: Optional[List[str]] = None


class PostImageOut(_Base):
    id: int
    url: str
    position: int


class MentionOut(_Base):
    id: int
    user_id: int
    mentioned_user: UserPublicOut


class PostCommentOut(_Base):
    id: int
    content: str
    post_id: int
    author: UserPublicOut
    created_at: datetime


class PostOut(_Base):
    id: int
    title: str
    content: str
    cover_image_url: Optional[str]
    category: str
    tags: Optional[str]
    location: Optional[str]
    read_time: int
    views: int
    is_published: bool
    is_featured: bool
    visibility: str
    moderation_status: str
    author_id: int
    author: UserPublicOut
    like_count: int = 0
    comment_count: int = 0
    mentions: List[MentionOut] = []
    images: List[PostImageOut] = []
    created_at: datetime
    updated_at: Optional[datetime]


class PostListOut(_Base):
    id: int
    title: str
    cover_image_url: Optional[str]
    category: str
    tags: Optional[str]
    location: Optional[str]
    read_time: int
    views: int
    is_featured: bool
    visibility: str
    moderation_status: str
    author: UserPublicOut
    like_count: int = 0
    comment_count: int = 0
    mentions: List[MentionOut] = []
    images: List[PostImageOut] = []
    created_at: datetime


class PaginatedPosts(BaseModel):
    items: List[PostListOut]
    total: int
    page: int
    pages: int
    per_page: int
