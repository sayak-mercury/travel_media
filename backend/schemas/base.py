from pydantic import BaseModel, field_serializer
from datetime import datetime, timezone


class _Base(BaseModel):
    """Shared base: ORM mode + UTC-aware datetime serialization."""
    model_config = {"from_attributes": True}

    @field_serializer("*")
    def _serialize_datetimes(self, v):
        if isinstance(v, datetime):
            if v.tzinfo is None:
                v = v.replace(tzinfo=timezone.utc)
            return v.strftime("%Y-%m-%dT%H:%M:%SZ")
        return v
