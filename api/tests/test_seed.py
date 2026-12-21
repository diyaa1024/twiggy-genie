import pytest
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from api.models import Cart, Dish, Restaurant, User
from data import seed as seed_module
from data.seed import DishRow, RestaurantRow, dish_values, restaurant_values

RESTAURANT = {
    "id": "R001",
    "name": "Chaat Hub 1",
    "city": "Bengaluru",
    "cuisine": "South Indian",
    "description": "South Indian favourites in Bengaluru, cooked fresh.",
    "lat": 13.04,
    "lng": 77.61,
    "rating": 4.7,
    "open_hours": "18:00-02:00",
    "is_open": True,
    "price_band": 2,
}
DISH = {
    "id": "D0001",
    "restaurant_id": "R001",
    "name": "Mysore Masala Dosa",
    "veg_type": "veg",
    "jain_friendly": False,
    "spice_level": 4,
    "allergens": ["dairy"],
    "price": 343,
    "prep_minutes": 10,
    "rating": 4.1,
}


def fake_dataset(monkeypatch, price):
    rows = {
        "restaurants.json": [RestaurantRow(**RESTAURANT)],
        "dishes.json": [DishRow(**DISH | {"price": price})],
    }
    monkeypatch.setattr(seed_module, "read_rows", lambda filename, row_type: rows[filename])


def test_running_twice_updates_instead_of_duplicating(session, monkeypatch):
    fake_dataset(monkeypatch, price=343)
    seed_module.seed(session)
    fake_dataset(monkeypatch, price=350)
    seed_module.seed(session)
    assert session.scalar(select(func.count()).select_from(Dish)) == 1
    assert session.scalar(select(Dish.price)) == 350


def test_opening_hours_are_split():
    values = restaurant_values(RestaurantRow(**RESTAURANT))
    assert (values["opens_at"].hour, values["closes_at"].hour) == (18, 2)
    assert "open_hours" not in values


def test_unknown_allergen_stops_the_load():
    with pytest.raises(ValueError, match="sesame"):
        dish_values(DishRow(**DISH | {"allergens": ["sesame"]}))


def test_missing_allergens_stop_the_load():
    without_allergens = {key: value for key, value in DISH.items() if key != "allergens"}
    with pytest.raises(ValueError, match="allergens"):
        DishRow(**without_allergens)


def test_database_refuses_a_second_active_cart(session):
    session.add_all([Restaurant(**restaurant_values(RestaurantRow(**RESTAURANT)))])
    user = User(email="asha@example.com")
    session.add(user)
    session.flush()
    session.add(Cart(user_id=user.id, restaurant_id="R001", status="ordered"))
    session.add(Cart(user_id=user.id, restaurant_id="R001"))
    session.flush()
    session.add(Cart(user_id=user.id, restaurant_id="R001"))
    with pytest.raises(IntegrityError, match="one_active_cart_per_user"):
        session.flush()
