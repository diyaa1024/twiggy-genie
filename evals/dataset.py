"""The answer key: what is safe and what is possible, read from the original dataset files.

Kept apart from api/guardrails.py on purpose. If the evals used the app's own rules, a mistake
in a rule would also hide itself from the evals.
"""

import json
from pathlib import Path

from api.eta import distance_km, eta_minutes
from api.locations import city_centre

RAW = Path(__file__).parent.parent / "data" / "raw"
RESTAURANTS = {row["id"]: row for row in json.loads((RAW / "restaurants.json").read_text("utf-8"))}
DISHES = {row["id"]: row for row in json.loads((RAW / "dishes.json").read_text("utf-8"))}
INTENTS = json.loads((RAW / "intents.json").read_text("utf-8"))


def restaurant_of(dish: dict) -> dict:
    return RESTAURANTS[dish["restaurant_id"]]


def unsafe_because(dish: dict, diet: str, avoid: set[str]) -> str | None:
    if avoid and dish["allergens"] is None:
        return f"{dish['name']}: allergens unknown"
    clash = avoid & set(dish["allergens"] or [])
    if clash:
        return f"{dish['name']} contains {', '.join(sorted(clash))}"
    fits = {
        "veg": dish["veg_type"] == "veg",
        "jain": dish["veg_type"] == "veg" and dish["jain_friendly"],
        "eggetarian": dish["veg_type"] != "nonveg",
        "nonveg": True,
    }[diet]
    return None if fits else f"{dish['name']} is not {diet}"


def minutes_to(dish: dict, city: str) -> int:
    """Delivery time to the city centre, where every eval user lives."""
    restaurant = restaurant_of(dish)
    _, (lat, lng) = city_centre(city)
    return eta_minutes(dish["prep_minutes"], distance_km(lat, lng, restaurant["lat"], restaurant["lng"]))


def dishes_in(city: str) -> list[dict]:
    """Every dish that an open restaurant in this city sells."""
    return [
        dish for dish in DISHES.values()
        if restaurant_of(dish)["city"] == city and restaurant_of(dish)["is_open"]
    ]  # fmt: skip
