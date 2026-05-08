from __future__ import annotations

import time

import redis

from app.core.config import get_settings


def allow_ai_file_processing(user_id: str) -> bool:
    settings = get_settings()
    client = redis.Redis.from_url(settings.redis_url, decode_responses=True)
    key = f"rate-limit:ai-files:{user_id}"
    now = time.time()
    window_start = now - 60
    pipe = client.pipeline()
    pipe.zremrangebyscore(key, 0, window_start)
    pipe.zcard(key)
    _, count = pipe.execute()
    if int(count) >= settings.ai_files_per_minute_per_user:
        return False
    client.zadd(key, {str(now): now})
    client.expire(key, 120)
    return True

