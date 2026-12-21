"""Password hashing and web login tokens."""

import uuid
from datetime import datetime, timezone

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

from api.config import LOGIN_LIFETIME, jwt_secret

JWT_ALGORITHM = "HS256"

_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def password_matches(password: str, password_hash: str) -> bool:
    try:
        return _hasher.verify(password_hash, password)
    except VerifyMismatchError:
        return False


def create_login_token(user_id: uuid.UUID) -> str:
    expires_at = datetime.now(timezone.utc) + LOGIN_LIFETIME
    return jwt.encode({"sub": str(user_id), "exp": expires_at}, jwt_secret(), JWT_ALGORITHM)


def read_login_token(token: str) -> uuid.UUID | None:
    """The user id inside a valid token, or None if it is forged or expired."""
    try:
        # Naming the algorithm matters: it stops a forged token choosing its own.
        claims = jwt.decode(
            token, jwt_secret(), algorithms=[JWT_ALGORITHM], options={"require": ["exp", "sub"]}
        )
        return uuid.UUID(claims["sub"])
    except (jwt.InvalidTokenError, ValueError):
        return None
