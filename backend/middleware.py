from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse
from jose import JWTError, jwt
from database import SessionLocal
import models
from config import settings

# Exact (method, path) pairs that never need a token
_PUBLIC_EXACT = frozenset({
    ("POST", "/api/auth/login"),
    ("POST", "/api/auth/register"),
    ("GET", "/api/health"),
})

# GET requests whose paths start with any of these prefixes are public
_PUBLIC_GET_PREFIXES = (
    "/api/videos",
    "/api/posts",
    "/api/users",
    "/uploads/",
)


def _is_public(method: str, path: str) -> bool:
    if (method, path) in _PUBLIC_EXACT:
        return True
    if method == "GET" and any(path.startswith(p) for p in _PUBLIC_GET_PREFIXES):
        return True
    return False


class AuthMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        request.state.user = None

        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header.split(" ", 1)[1]
            db = SessionLocal()
            try:
                payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
                raw_sub = payload.get("sub")
                if raw_sub is not None:
                    user = db.query(models.User).filter(
                        models.User.id == int(raw_sub),
                        models.User.is_active == True,
                    ).first()
                    request.state.user = user
            except (JWTError, ValueError, Exception):
                pass
            finally:
                db.close()

        if not _is_public(request.method, request.url.path) and not request.state.user:
            return JSONResponse({"detail": "Not authenticated"}, status_code=401)

        return await call_next(request)
