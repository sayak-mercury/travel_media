import models


def enrich_video(video: models.Video) -> dict:
    """Build a dict from a Video ORM object including computed fields."""
    d = {c.name: getattr(video, c.name) for c in video.__table__.columns}
    d["author"] = video.author
    d["like_count"] = len(video.likes)
    d["comment_count"] = len(video.comments)
    return d


def enrich_post(post: models.Post) -> dict:
    """Build a dict from a Post ORM object including computed fields."""
    d = {c.name: getattr(post, c.name) for c in post.__table__.columns}
    d["author"] = post.author
    d["like_count"] = len(post.likes)
    d["comment_count"] = len(post.comments)
    d["mentions"] = post.mentions
    d["images"] = post.images
    return d


def calc_read_time(content: str) -> int:
    """Estimate reading time in minutes based on word count."""
    return max(1, round(len(content.split()) / 200))
