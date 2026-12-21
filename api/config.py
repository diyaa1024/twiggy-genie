"""Settings from environment variables, plus fixed app constants."""

import os
from datetime import timedelta

# HS256 signs with a 32-byte hash, so a shorter secret would be the weakest link.
MIN_JWT_SECRET_LENGTH = 32
LOGIN_LIFETIME = timedelta(days=7)


def database_url() -> str:
    url = _required("DATABASE_URL")
    # Neon gives a plain "postgresql://" URL. SQLAlchemy would read that as the
    # older psycopg2 driver, so name the driver we installed.
    return url.replace("postgresql://", "postgresql+psycopg://", 1)


def jwt_secret() -> str:
    secret = _required("JWT_SECRET")
    if len(secret) < MIN_JWT_SECRET_LENGTH:
        raise RuntimeError(f"JWT_SECRET must be at least {MIN_JWT_SECRET_LENGTH} characters")
    return secret


def _required(name: str) -> str:
    value = os.environ.get(name)
    if not value:
        raise RuntimeError(f"{name} is not set. See .env.example.")
    return value
