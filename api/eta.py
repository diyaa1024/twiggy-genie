"""Delivery time estimate: cooking + travel + handover."""

import math

from api.config import HANDOVER_MINUTES, RIDER_SPEED_KMH

EARTH_RADIUS_KM = 6371


def distance_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Straight-line distance over the Earth's surface (the haversine formula)."""
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    half_dphi = (phi2 - phi1) / 2
    half_dlng = math.radians(lng2 - lng1) / 2
    a = math.sin(half_dphi) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(half_dlng) ** 2
    return 2 * EARTH_RADIUS_KM * math.asin(math.sqrt(a))


def eta_minutes(prep_minutes: int, km: float) -> int:
    """Rounded up, so we never promise a faster delivery than we calculated.

    For several dishes, pass the longest prep time: a kitchen cooks them together.
    """
    travel_minutes = km / RIDER_SPEED_KMH * 60
    return math.ceil(prep_minutes + travel_minutes + HANDOVER_MINUTES)
