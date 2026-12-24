"""Restaurant search and menus, seen from one user's address and profile.

The REST routes and the MCP tools both call these functions, so they cannot disagree.
"""

from collections import defaultdict
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session, contains_eager

from api.eta import distance_km, eta_minutes
from api.guardrails import check_dish
from api.injection import screen_description
from api.models import Dish, Profile, Restaurant
from api.nothing_found import explain
from api.opening_hours import closed_reason
from api.schemas import (
    DishOutput,
    MenuOutput,
    RestaurantOutput,
    SearchFilters,
    SearchOutput,
    SearchResult,
)
from api.search_words import read_query
from api.words import words

TOP_DISHES = 3


def search_restaurants(
    session: Session, profile: Profile, filters: SearchFilters, now: datetime
) -> SearchOutput:
    """Restaurants in the user's city with at least one dish that fits and is safe.

    The filters run in Python, not SQL. A city has only 500 dishes, and this way
    safety is decided by guardrails.py alone, not by a second copy of it in SQL.
    """
    filters = read_query(filters)
    matches: dict[str, list[DishOutput]] = defaultdict(list)
    restaurants: dict[str, Restaurant] = {}
    hidden: list[DishOutput] = []
    in_city = [(dish, _dish_output(dish, profile)) for dish in _dishes_in_city(session, profile.city)]

    for dish, output in in_city:
        if not _fits(dish, output, filters):
            continue
        if not output.allowed_for_you:
            hidden.append(output)
            continue
        matches[dish.restaurant_id].append(output)
        restaurants[dish.restaurant_id] = dish.restaurant

    results = [_result(restaurants[id], dishes, profile, now) for id, dishes in matches.items()]
    # Places that can take an order now come first, then the best rated, then the fastest.
    results.sort(key=lambda r: (not r.accepting_orders, -r.rating, r.fastest_eta_minutes, r.id))
    return SearchOutput(
        restaurants=results[: filters.limit],
        total_restaurants=len(results),
        hidden_dish_count=len(hidden),
        hidden_reasons=sorted({dish.blocked_reason for dish in hidden}),
        nothing_found=None if results else explain(
            in_city, hidden, any(_is_named(dish, filters) for dish, _ in in_city), filters, profile.city, now
        ),
    )


def get_menu(
    session: Session, profile: Profile, restaurant_id: str, now: datetime
) -> MenuOutput | None:
    """Every dish, including blocked ones with the reason. None if there is no such restaurant."""
    restaurant = session.get(Restaurant, restaurant_id)
    if restaurant is None:
        return None
    dishes = sorted(restaurant.dishes, key=lambda dish: dish.id)
    return MenuOutput(
        restaurant=RestaurantOutput(**restaurant_fields(restaurant, profile, now)),
        dishes=[_dish_output(dish, profile) for dish in dishes],
    )


def _dishes_in_city(session: Session, city: str) -> list[Dish]:
    # contains_eager reuses the joined restaurant. Without it, reading
    # dish.restaurant would run one more query for every restaurant.
    statement = (
        select(Dish)
        .join(Dish.restaurant)
        .where(Restaurant.city == city)
        .options(contains_eager(Dish.restaurant))
    )
    return list(session.scalars(statement))


def _fits(dish: Dish, output: DishOutput, filters: SearchFilters) -> bool:
    """Whether the dish is what the user asked for. Safety is decided separately."""
    restaurant = dish.restaurant
    f = filters
    return (
        _is_named(dish, f)
        and (not f.veg_only or dish.veg_type == "veg")
        and (not f.jain_only or dish.jain_friendly)
        and (f.max_price is None or dish.price <= f.max_price)
        and (f.min_rating is None or restaurant.rating >= f.min_rating)
        and (f.max_eta_minutes is None or output.eta_minutes <= f.max_eta_minutes)
        and (f.min_spice is None or dish.spice_level >= f.min_spice)
        and (f.max_spice is None or dish.spice_level <= f.max_spice)
    )


def _is_named(dish: Dish, f: SearchFilters) -> bool:
    """Whether it is the food or place asked for, leaving aside price, time and spice."""
    restaurant = dish.restaurant
    return (
        # Restaurant names are left out of `query` because they mislead:
        # "Biryani Hub 96" serves seafood.
        (f.query is None or words(f.query) <= words(f"{dish.name} {restaurant.cuisine}"))
        and (f.restaurant_name is None or words(f.restaurant_name) <= words(restaurant.name))
        and (f.cuisine is None or f.cuisine.strip().lower() == restaurant.cuisine.lower())
    )


def _result(
    restaurant: Restaurant, dishes: list[DishOutput], profile: Profile, now: datetime
) -> SearchResult:
    best_first = sorted(dishes, key=lambda dish: (-dish.rating, dish.price, dish.id))
    return SearchResult(
        **restaurant_fields(restaurant, profile, now),
        fastest_eta_minutes=min(dish.eta_minutes for dish in dishes),
        matching_dish_count=len(dishes),
        top_dishes=best_first[:TOP_DISHES],
    )


def restaurant_fields(restaurant: Restaurant, profile: Profile, now: datetime) -> dict:
    reason = closed_reason(restaurant, now)
    description, flagged = screen_description(restaurant.description)
    return {
        "id": restaurant.id,
        "name": restaurant.name,
        "city": restaurant.city,
        "cuisine": restaurant.cuisine,
        "rating": restaurant.rating,
        "price_band": restaurant.price_band,
        "open_hours": f"{restaurant.opens_at:%H:%M}-{restaurant.closes_at:%H:%M}",
        "accepting_orders": reason is None,
        "closed_reason": reason,
        "delivers_to_you": restaurant.city == profile.city,
        "untrusted_description": description,
        "description_flagged": flagged,
    }


def _dish_output(dish: Dish, profile: Profile) -> DishOutput:
    block = check_dish(dish, profile)
    return DishOutput(
        id=dish.id,
        name=dish.name,
        veg_type=dish.veg_type,
        jain_friendly=dish.jain_friendly,
        spice_level=dish.spice_level,
        allergens=dish.allergens,
        price=dish.price,
        rating=dish.rating,
        eta_minutes=eta_from(dish.restaurant, dish.prep_minutes, profile),
        allowed_for_you=block is None,
        blocked_reason=block.reason if block else None,
        cannot_verify=profile.unverified_allergens,
    )


def eta_from(restaurant: Restaurant, prep_minutes: int, profile: Profile) -> int | None:
    """Minutes to the user's address, or None if the restaurant is in another city."""
    if restaurant.city != profile.city:
        return None
    km = distance_km(restaurant.lat, restaurant.lng, profile.lat, profile.lng)
    return eta_minutes(prep_minutes, km)
