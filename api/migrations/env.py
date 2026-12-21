"""Connects Alembic to our models and DATABASE_URL."""

from alembic import context

from api.database import get_engine
from api.models import Base

with get_engine().connect() as connection:
    context.configure(connection=connection, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()
