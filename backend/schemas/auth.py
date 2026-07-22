from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
from .base import _Base


class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    full_name: Optional[str] = None


class UserLogin(BaseModel):
    username: str
    password: str


class UserPublicOut(_Base):
    id: int
    username: str
    full_name: Optional[str]
    avatar_url: Optional[str]
    bio: Optional[str]
    created_at: datetime


class UserOut(UserPublicOut):
    email: str
    is_admin: bool


class UserProfileOut(UserPublicOut):
    follower_count: int = 0
    following_count: int = 0
    video_count: int = 0
    post_count: int = 0
    is_following: bool = False


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None


class PasswordChange(BaseModel):
    current_password: str
    new_password: str


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut


class AdminUserUpdate(BaseModel):
    is_active: Optional[bool] = None
    is_admin: Optional[bool] = None
    full_name: Optional[str] = None
    bio: Optional[str] = None
