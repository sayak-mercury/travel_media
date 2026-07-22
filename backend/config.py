from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    SECRET_KEY: str = "supersecret-adventure-vlog-key"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 10080
    DATABASE_URL: str = "sqlite:///./vlogdb.sqlite3"
    UPLOAD_DIR: str = "uploads"
    YOUTUBE_API_KEY: str = ""

    class Config:
        env_file = ".env"

settings = Settings()
