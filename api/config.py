"""Settings from environment variables, plus fixed app constants."""

import os
from datetime import timedelta, timezone

# HS256 signs with a 32-byte hash, so a shorter secret would be the weakest link.
MIN_JWT_SECRET_LENGTH = 32
LOGIN_LIFETIME = timedelta(days=7)

# India has one time zone and no daylight saving, so a fixed offset is enough.
IST = timezone(timedelta(hours=5, minutes=30), "IST")

# Delivery time = cooking + travel + handover. See docs/WALKTHROUGH_NOTES.md.
RIDER_SPEED_KMH = 25
HANDOVER_MINUTES = 3

# The most of one dish an order may have. Catches slips like 100 instead of 10.
MAX_QUANTITY = 50

# Spending above this always needs the exact total confirmed, whatever the budget.
HIGH_VALUE_TOTAL = 2000

# How long a preview's confirmation id stays valid.
CONFIRMATION_LIFETIME = timedelta(minutes=5)

# Seconds after placing when each status begins. Short, so a demo shows the whole
# journey in five minutes. Delivered is fixed here, not at the estimated time, for the same reason.
ORDER_TIMELINE = (
    ("PLACED", 0),
    ("ACCEPTED", 30),
    ("PREPARING", 90),
    ("OUT_FOR_DELIVERY", 180),
    ("DELIVERED", 300),
)
# The user can still cancel in these statuses: the kitchen has not started cooking.
CANCELLABLE = ("PLACED", "ACCEPTED")

# How many eval tokens one address may create per minute. Our own eval run needs
# about 40, so this stops abuse without getting in the way of testing.
EVAL_TOKENS_PER_MINUTE = 60

# Chat messages per user per minute. Each one costs several model calls.
CHAT_MESSAGES_PER_MINUTE = 15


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


def enforce_open_hours() -> bool:
    """Set ENFORCE_OPEN_HOURS=false to go by the dataset's is_open flag alone."""
    return os.environ.get("ENFORCE_OPEN_HOURS", "true").lower() != "false"


def _required(name: str) -> str:
    value = os.environ.get(name)
    if not value:
        raise RuntimeError(f"{name} is not set. See .env.example.")
    return value


def mcp_url() -> str:
    """Where Genie finds the MCP server. By default, this same app."""
    return os.environ.get("MCP_URL", "http://127.0.0.1:8000/mcp")
