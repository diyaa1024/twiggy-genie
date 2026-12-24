"""When a search finds nothing: the true reason, and real dishes to offer instead.

Without this, the model only saw an empty list, so it guessed. It blamed the user's budget
for food nobody sells, and offered dishes that do not exist.
"""

from datetime import datetime

from api.models import Dish
from api.opening_hours import closed_reason
from api.schemas import Alternative, DishOutput, NothingFound, SearchFilters
from api.words import words

MAX_ALTERNATIVES = 3
DishForUser = tuple[Dish, DishOutput]  # a dish, and how it looks to this user


def explain(
    in_city: list[DishForUser], hidden: list[DishOutput], sold_here: bool, filters: SearchFilters,
    city: str, now: datetime,
) -> NothingFound:  # fmt: skip
    """`hidden` fit the search but are not allowed. `sold_here` ignores price, time and spice."""
    return NothingFound(
        reason=_reason(hidden, sold_here, filters, city),
        alternatives=_alternatives(in_city, hidden, filters, now),
    )


def _reason(hidden: list[DishOutput], sold_here: bool, filters: SearchFilters, city: str) -> str:
    if hidden:
        why = "; ".join(sorted({dish.blocked_reason for dish in hidden}))
        return f"Every match is unsafe or unsuitable for this user: {why}."
    if sold_here:
        return "It is sold here, but not within the price, time, spice or rating asked for."
    asked = [filters.query, filters.cuisine, filters.restaurant_name]
    name = ", ".join(repr(text) for text in asked if text)
    return f"Nothing in {city} matches {name}, at any price. Diet and allergies are not the reason."


def _alternatives(
    in_city: list[DishForUser], hidden: list[DishOutput], filters: SearchFilters, now: datetime
) -> list[Alternative]:
    """The closest dishes: similar name first, then the same kind of restaurant, then best rated."""
    wanted = words(f"{filters.query or ''} {filters.cuisine or ''}")
    hidden_ids = {dish.id for dish in hidden}
    hidden_cuisines = {dish.restaurant.cuisine for dish, _ in in_city if dish.id in hidden_ids}

    def closeness(entry: DishForUser) -> tuple:
        dish, _ = entry
        shared = len(wanted & words(f"{dish.name} {dish.restaurant.cuisine}"))
        same_kind = dish.restaurant.cuisine in hidden_cuisines
        return (-shared, not same_kind, -dish.rating, dish.price, dish.id)  # smallest comes first

    chosen: dict[str, Alternative] = {}
    for dish, output in sorted(in_city, key=closeness):
        # "Fried Rice (Large)" and "Fried Rice (Combo)" are one idea, not two.
        idea = dish.name.split(" (")[0]
        if idea in chosen or not _can_offer(dish, output, filters, now):
            continue
        chosen[idea] = Alternative(
            **output.model_dump(), restaurant_id=dish.restaurant_id, restaurant_name=dish.restaurant.name
        )
        if len(chosen) == MAX_ALTERNATIVES:
            break
    return list(chosen.values())


def _can_offer(dish: Dish, output: DishOutput, filters: SearchFilters, now: datetime) -> bool:
    return (
        output.allowed_for_you
        and closed_reason(dish.restaurant, now) is None
        and (not filters.veg_only or dish.veg_type == "veg")
        and (not filters.jain_only or dish.jain_friendly)
        and (filters.max_price is None or dish.price <= filters.max_price)
        and (filters.max_eta_minutes is None or output.eta_minutes <= filters.max_eta_minutes)
    )
