"""Database connection. Routes receive a session through `get_session`."""

from collections.abc import Iterator
from functools import lru_cache

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session

from api.config import database_url


@lru_cache
def get_engine() -> Engine:
    # Neon sleeps when idle and drops its connections. pool_pre_ping checks a
    # connection before using it, so the first request after a nap does not fail.
    return create_engine(database_url(), pool_pre_ping=True)


def get_session() -> Iterator[Session]:
    """One session per request. Anything not committed is rolled back."""
    with Session(get_engine()) as session:
        yield session
