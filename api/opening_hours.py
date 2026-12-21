"""Whether a restaurant can take an order right now."""

from datetime import datetime, time, timezone

from api.config import IST, enforce_open_hours
from api.models import Restaurant


def current_time() -> datetime:
    """The clock. Routes depend on this, so tests can set the time."""
    return datetime.now(timezone.utc)


def closed_reason(restaurant: Restaurant, now: datetime) -> str | None:
    """Why it cannot take orders at `now`, or None if it can."""
    if not restaurant.is_open:
        return "Orders unavailable currently."
    if enforce_open_hours() and not within_hours(
        now.astimezone(IST).time(), restaurant.opens_at, restaurant.closes_at
    ):
        return f"Orders unavailable currently. Opens at {restaurant.opens_at:%H:%M} IST."
    return None


def within_hours(at: time, opens: time, closes: time) -> bool:
    if opens < closes:
        return opens <= at < closes
    # Closes after midnight (18:00-02:00): open late in the evening OR early in the morning.
    return at >= opens or at < closes
