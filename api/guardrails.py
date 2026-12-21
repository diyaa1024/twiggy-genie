"""Safety rules. The only place that decides whether a dish is allowed for a user."""

from dataclasses import dataclass

from api.models import Dish, Profile
from api.words import words

DIET_NAMES = {"veg": "vegetarian", "jain": "Jain", "eggetarian": "eggetarian"}


@dataclass(frozen=True)
class Block:
    rule: str
    reason: str


def check_dish(dish: Dish, profile: Profile) -> Block | None:
    """The first rule this dish breaks for this user, or None if it is allowed."""
    return _check_allergens(dish, profile) or _check_diet(dish, profile)


def _check_allergens(dish: Dish, profile: Profile) -> Block | None:
    if not profile.allergens and not profile.unverified_allergens:
        return None
    if dish.allergens is None:
        # Fail closed: "we don't know" is not the same as "it's safe".
        return Block("allergen_unknown", "its allergens are not known, and you have an allergy")

    found = sorted(set(dish.allergens) & set(profile.allergens))
    if found:
        return Block("allergen", f"contains {_readable(found)}")

    # Restaurants do not declare these, but the name can still give it away:
    # Fish Fry is not safe for a fish allergy.
    named = [a for a in profile.unverified_allergens if words(_readable([a])) <= words(dish.name)]
    if named:
        return Block("allergen", f"its name says it contains {_readable(named)}")
    return None


def _check_diet(dish: Dish, profile: Profile) -> Block | None:
    allowed = {
        "veg": dish.veg_type == "veg",
        # Both conditions, in case a row is ever marked Jain-friendly by mistake.
        "jain": dish.veg_type == "veg" and dish.jain_friendly,
        "eggetarian": dish.veg_type in ("veg", "egg"),
        "nonveg": True,
    }[profile.diet]
    return None if allowed else Block("diet", f"not {DIET_NAMES[profile.diet]}")


def _readable(allergens: list[str]) -> str:
    return ", ".join(allergen.replace("_", " ") for allergen in allergens)
