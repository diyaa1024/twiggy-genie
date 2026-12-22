"""Random bearer tokens for MCP clients. Only their hashes are stored."""

import hashlib
import secrets

from sqlalchemy import select
from sqlalchemy.orm import Session

from api.models import McpToken, User


def issue_token(session: Session, user: User) -> str:
    """Create a token for this user. It can only be shown now: we keep just the hash."""
    token = secrets.token_urlsafe(32)
    session.add(McpToken(user_id=user.id, token_hash=hash_token(token)))
    return token


def find_token_user(session: Session, token: str) -> User | None:
    statement = (
        select(User)
        .join(McpToken, McpToken.user_id == User.id)
        .where(McpToken.token_hash == hash_token(token), McpToken.revoked_at.is_(None))
    )
    return session.scalar(statement)


def hash_token(token: str) -> str:
    # Fast SHA-256 is fine here, unlike for passwords: a 256-bit random token
    # cannot be guessed, so there is nothing for a slow hash to protect.
    return hashlib.sha256(token.encode()).hexdigest()
