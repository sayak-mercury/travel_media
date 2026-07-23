import enum


class CategoryEnum(str, enum.Enum):
    travel = "travel"
    riding = "riding"
    adventure = "adventure"
    gear = "gear"
    tips = "tips"


class NotificationTypeEnum(str, enum.Enum):
    like = "like"
    comment = "comment"
    follow = "follow"
    mention = "mention"
    friend_request = "friend_request"
    friend_accept = "friend_accept"


class FriendshipStatusEnum(str, enum.Enum):
    pending = "pending"
    accepted = "accepted"
    rejected = "rejected"


class VisibilityEnum(str, enum.Enum):
    public = "public"
    community = "community"
    close_friends = "close_friends"


class ModerationStatusEnum(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"
