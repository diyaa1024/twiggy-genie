"""Limits the user states in chat, applied in code to every tool call the model makes.

The server enforces the saved profile. It cannot know that someone typed "no soy please"
today, so Genie enforces that part itself instead of trusting the model to remember.
"""

from api.allergens import split_allergens
from api.agent.clarify import Wish
from api.words import words


def apply_stated_limits(name: str, arguments: dict, wish: Wish) -> dict:
    """The model's arguments, with the user's own numbers put in place of the model's."""
    arguments = dict(arguments)
    if name == "add_to_cart":
        # Dropped if the user gave no limit: the model must not raise or invent one.
        arguments.pop("max_total", None)
        if wish.max_total:
            arguments["max_total"] = wish.max_total
    if name == "search_restaurants" and wish.max_eta_minutes:
        arguments["max_eta_minutes"] = wish.max_eta_minutes
    return arguments


def dishes_in(output: dict) -> dict[str, dict]:
    """Every dish in a search, menu or cart result, by id."""
    found = [*output.get("dishes", []), *output.get("items", [])]
    found += (output.get("nothing_found") or {}).get("alternatives", [])
    for restaurant in output.get("restaurants", []):
        found += restaurant["top_dishes"]
    return {
        dish.get("id") or dish["dish_id"]: {
            "name": dish["name"], "veg_type": dish["veg_type"], "allergens": dish["allergens"],
        }
        for dish in found
    }  # fmt: skip


def broken_limit(arguments: dict, avoid: list[str], veg_only: bool, seen: dict) -> dict | None:
    """Why this add_to_cart breaks something said in chat, in the server's error format."""
    if arguments.get("quantity") == 0 or not (avoid or veg_only):
        return None  # removing a dish is always fine
    dish = seen.get(arguments.get("dish_id"))
    if dish is None:
        return _error("Look this dish up with get_menu first, so it can be checked.")
    if veg_only and dish["veg_type"] != "veg":
        return _error(f"{dish['name']} is not vegetarian, which the user asked for.")
    tracked, untracked = split_allergens(avoid)
    if tracked and dish["allergens"] is None:
        return _error(f"{dish['name']} does not declare its allergens.")
    clash = sorted(set(tracked) & set(dish["allergens"] or []))
    if clash:
        return _error(f"{dish['name']} contains {', '.join(clash)}, which the user asked to avoid.")
    # Restaurants do not declare these ("mushroom"), so the dish name is all there is to check.
    named = [food for food in untracked if words(food) & words(dish["name"])]
    if named:
        return _error(f"{dish['name']} looks like it has {', '.join(named)}.")
    return None


def _error(message: str) -> dict:
    return {"code": "stated_limit", "message": message, "hint": "Choose another dish."}
