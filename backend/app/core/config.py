from __future__ import annotations

from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "postgresql://claimflow:claimflow@postgres:5432/claimflow"
    redis_url: str = "redis://redis:6379/0"

    aws_access_key_id: str = "minioadmin"
    aws_secret_access_key: str = "minioadmin"
    s3_bucket_name: str = "claimflow-uploads"
    s3_region: str = "us-east-1"
    s3_endpoint: str | None = "http://minio:9000"

    moondream_api_key: str | None = None
    moondream_model: str = "moondream-2B"

    secret_key: str = Field(default="change-me-in-production")
    frontend_url: str = "http://localhost:5173"
    access_token_lifetime_seconds: int = 60 * 60 * 24
    ai_files_per_minute_per_user: int = 10

    google_oauth_client_id: str | None = None
    google_oauth_client_secret: str | None = None

    @property
    def async_database_url(self) -> str:
        if self.database_url.startswith("postgresql+asyncpg://"):
            return self.database_url
        if self.database_url.startswith("postgresql://"):
            return self.database_url.replace("postgresql://", "postgresql+asyncpg://", 1)
        return self.database_url

    @property
    def sync_database_url(self) -> str:
        if self.database_url.startswith("postgresql+psycopg://"):
            return self.database_url
        if self.database_url.startswith("postgresql+asyncpg://"):
            return self.database_url.replace("postgresql+asyncpg://", "postgresql+psycopg://", 1)
        if self.database_url.startswith("postgresql://"):
            return self.database_url.replace("postgresql://", "postgresql+psycopg://", 1)
        return self.database_url


@lru_cache
def get_settings() -> Settings:
    return Settings()

