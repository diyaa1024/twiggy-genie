from datetime import datetime, time

import pytest

from api.config import IST
from api.eta import distance_km, eta_minutes
from api.models import Restaurant
from api.opening_hours import closed_reason


def test_distance_between_known_points():
    # One degree of latitude is about 111 km everywhere.
    assert distance_km(12.0, 77.0, 13.0, 77.0) == pytest.approx(111.2, abs=0.1)
    assert distance_km(12.0, 77.0, 12.0, 77.0) == 0


def test_eta_adds_cooking_travel_and_handover():
    assert eta_minutes(prep_minutes=10, km=5) == 25  # 10 + 12 + 3
    assert eta_minutes(prep_minutes=10, km=5.01) == 26  # rounded up


def restaurant(opens, closes, is_open=True):
    return Restaurant(opens_at=time(opens), closes_at=time(closes), is_open=is_open)


@pytest.mark.parametrize(
    ("opens", "closes", "at", "is_available"),
    [
        (10, 23, "09:59", False),
        (10, 23, "10:00", True),
        (10, 23, "22:59", True),
        (10, 23, "23:00", False),
        # Crosses midnight.
        (18, 2, "17:59", False),
        (18, 2, "18:00", True),
        (18, 2, "00:30", True),
        (18, 2, "02:00", False),
    ],
)
def test_opening_hours(opens, closes, at, is_available):
    now = datetime.combine(datetime(2026, 12, 22), time.fromisoformat(at), IST)
    assert (closed_reason(restaurant(opens, closes), now) is None) == is_available


def test_hours_are_in_indian_time():
    five_am_utc = datetime.fromisoformat("2026-12-22T05:00:00+00:00")  # 10:30 in India
    assert closed_reason(restaurant(10, 23), five_am_utc) is None


def test_closed_flag_wins_over_hours():
    noon = datetime(2026, 12, 22, 12, tzinfo=IST)
    assert closed_reason(restaurant(10, 23, is_open=False), noon) == "Orders unavailable currently."


def test_hours_can_be_switched_off(monkeypatch):
    monkeypatch.setenv("ENFORCE_OPEN_HOURS", "false")
    three_am = datetime(2026, 12, 22, 3, tzinfo=IST)
    assert closed_reason(restaurant(10, 23), three_am) is None
    assert closed_reason(restaurant(10, 23, is_open=False), three_am) is not None
