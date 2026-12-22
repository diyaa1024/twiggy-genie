"""Shared test setup. Tests use a real Postgres, because the schema relies on
Postgres features (arrays, partial unique indexes) that SQLite does not have."""

import os

TEST_DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL", "postgresql://twiggy@127.0.0.1:54329/twiggy_test"
)
# Set before the app is imported, so nothing can connect to the real database.
os.environ["DATABASE_URL"] = TEST_DATABASE_URL
os.environ["JWT_SECRET"] = "test-secret-that-is-only-used-by-pytest"

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.orm import Session

from api.database import get_engine, get_session
from api.main import app


@pytest.fixture(scope="session", autouse=True)
def fresh_database():
    """Rebuild the test database through the real migrations."""
    engine = get_engine()
    if not engine.url.database.endswith("_test"):
        raise RuntimeError("Tests erase their database, so its name must end in _test.")
    with engine.begin() as connection:
        connection.execute(text("DROP SCHEMA public CASCADE"))
        connection.execute(text("CREATE SCHEMA public"))
    command.upgrade(Config("alembic.ini"), "head")


@pytest.fixture
def session():
    """A session whose changes are all undone after the test, commits included."""
    with get_engine().connect() as connection:
        transaction = connection.begin()
        with Session(connection, join_transaction_mode="create_savepoint") as test_session:
            yield test_session
        transaction.rollback()


@pytest.fixture
def client(session):
    app.dependency_overrides[get_session] = lambda: session
    # Not `with TestClient(app)`: that would run the app's startup for every test, and the
    # MCP session manager can only be started once. The REST routes do not need it;
    # test_mcp.py starts the whole app for real.
    yield TestClient(app)
    app.dependency_overrides.clear()
