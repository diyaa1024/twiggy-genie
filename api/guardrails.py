"""Safety rules. The only place that decides whether a dish or a cart is allowed.

`check_cart` runs at every step that leads to an order, and never trusts that an
earlier step already checked.
"""

from dataclasses import dataclass
from datetime import datetime

from sqlalchemy.orm import Session

from api.models import Dish, GuardrailEvent, Profile, Restaurant, User
from api.opening_hours import closed_reason
from api.words import words

DIET_NAMES = {"veg": "vegetarian", "jain": "Jain", "eggetarian": "eggetarian"}


@dataclass(frozen=True)
class Block:
    rule: str
    reason: str
    dish_id: str | None = None


def cart_total(quantities: dict[Dish, int]) -> int:
    return sum(dish.price * quantity for dish, quantity in quantities.items())


def check_cart(
    restaurant: Restaurant,
    quantities: dict[Dish, int],
    max_total: int | None,
    profile: Profile,
    now: datetime,
) -> Block | None:
    """The first rule this cart breaks for this user, or None if it may go ahead."""
    # Dishes first: "contains peanut" matters more to the user than "closed".
    for dish in quantities:
        block = check_dish(dish, profile)
        if block:
            return Block(block.rule, f"{dish.name} is not allowed: {block.reason}.", dish.id)

    if restaurant.city != profile.city:
        reason = f"{restaurant.name} is in {restaurant.city} and does not deliver to {profile.city}."
        return Block("out_of_area", reason)

    closed = closed_reason(restaurant, now)
    if closed:
        return Block("closed", f"{restaurant.name}: {closed}")

    total = cart_total(quantities)
    if max_total is not None and total > max_total:
        reason = f"The total would be ₹{total:,}, which is ₹{total - max_total:,} over the ₹{max_total:,} limit."
        return Block("over_budget", reason)
    return None


def record_block(
    session: Session, user: User, tool: str, restaurant: Restaurant, block: Block
) -> None:
    """Log what was blocked and why, for the chat's explanations and the evals."""
    session.add(
        GuardrailEvent(
            user_id=user.id,
            tool=tool,
            rule=block.rule,
            dish_id=block.dish_id,
            restaurant_id=restaurant.id,
            reason=block.reason,
        )
    )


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
