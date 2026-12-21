from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

import pytest
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from api.cart import change_cart, view_cart
from api.config import IST
from api.database import get_engine
from api.models import Cart, CartItem, Dish, GuardrailEvent, Profile, Restaurant, User
from api.schemas import CartChange
from api.tests.test_auth import bearer, sign_up
from api.tests.test_catalogue import dish, restaurant, set_clock

NOON = datetime(2026, 12, 22, 12, tzinfo=IST)


@pytest.fixture
def menu(session):
    session.add_all(
        [
            restaurant("R1", "Dosa Point 1", "South Indian"),
            restaurant("R2", "Tadka 2", "North Indian"),
            restaurant("R3", "Shut 3", "North Indian", is_open=False),
            restaurant("R4", "Far 4", "North Indian", city="Mumbai"),
            dish("D1", "R1", "Masala Dosa", price=200, prep=10),
            dish("D2", "R1", "Idli Sambar", price=150, prep=25),
            dish("D3", "R1", "Lemon Rice", allergens=["peanut"]),
            dish("D4", "R1", "Chettinad Chicken", veg_type="nonveg"),
            dish("D5", "R2", "Dal Makhani", price=250),
            dish("D6", "R3", "Dal Makhani"),
            dish("D7", "R4", "Dal Makhani"),
        ]
    )
    session.commit()
    set_clock(12)


@pytest.fixture
def cart(client, menu):
    """The cart of a vegetarian in Pune with a peanut allergy and a ₹400 usual budget."""
    return CartClient(client, "asha@example.com")


class CartClient:
    def __init__(self, client, email):
        self.client = client
        signed_up = sign_up(client, email=email, allergens=["peanut"], locality="City Centre")
        self.headers = bearer(signed_up.json()["access_token"])

    def send(self, dish_id, **change):
        body = {"dish_id": dish_id, **change}
        return self.client.post("/api/cart/items", json=body, headers=self.headers)

    def change(self, dish_id, **change):
        response = self.send(dish_id, **change)
        assert response.status_code == 200, response.text
        return response.json()

    def refused(self, dish_id, **change):
        response = self.send(dish_id, **change)
        assert response.status_code == 409, response.text
        return response.json()["error"]

    def view(self):
        return self.client.get("/api/cart", headers=self.headers).json()

    def quantities(self):
        return {item["dish_id"]: item["quantity"] for item in self.view()["items"]}


def test_empty_cart(cart):
    empty = cart.view()
    assert (empty["restaurant"], empty["items"], empty["total"]) == (None, [], 0)


def test_totals_and_eta(cart):
    cart.change("D1", quantity=2)
    result = cart.change("D2")
    assert result["total"] == 550
    assert result["items"][0]["line_total"] == 400
    assert result["eta_minutes"] == 28  # slowest dish 25 + handover 3
    assert result["over_default_budget_by"] == 150  # allowed, but pointed out
    assert result["problem"] is None


def test_add_set_and_remove(cart):
    cart.change("D1")
    assert cart.change("D1")["items"][0]["quantity"] == 2
    assert cart.change("D1", quantity=5, mode="set")["items"][0]["quantity"] == 5
    assert cart.change("D1", quantity=0, mode="set")["items"] == []
    assert cart.refused("D1", quantity=0, mode="set")["code"] == "not_in_cart"


@pytest.mark.parametrize(
    ("dish_id", "code"),
    [("D3", "allergen"), ("D4", "diet"), ("D6", "closed"), ("D7", "out_of_area")],
)
def test_guardrails_refuse_and_log(cart, session, dish_id, code):
    error = cart.refused(dish_id)
    assert error["code"] == code and error["hint"]
    assert cart.quantities() == {}
    event = session.scalars(select(GuardrailEvent)).one()
    assert (event.rule, event.tool, event.reason) == (code, "add_to_cart", error["message"])


def test_closed_after_hours(cart):
    set_clock(3)
    assert "Opens at 10:00" in cart.refused("D1")["message"]


def test_stated_limit(cart):
    error = cart.refused("D1", quantity=2, max_total=300)
    assert error["code"] == "over_budget"
    assert error["message"] == "The total would be ₹400, which is ₹100 over the ₹300 limit."


def test_limit_is_remembered_when_later_calls_forget_it(cart):
    cart.refused("D1", quantity=2, max_total=300)
    cart.change("D1")
    assert cart.refused("D2")["code"] == "over_budget"
    assert cart.quantities() == {"D1": 1}
    # Switching restaurant must not lose it either.
    assert cart.refused("D5", quantity=2, start_new_cart=True)["code"] == "over_budget"
    assert cart.quantities() == {"D1": 1}


def test_one_restaurant_per_cart(cart):
    cart.change("D1")
    assert cart.refused("D5")["code"] == "different_restaurant"
    assert cart.quantities() == {"D1": 1}
    switched = cart.change("D5", start_new_cart=True)
    assert switched["restaurant"]["id"] == "R2"
    assert cart.quantities() == {"D5": 1}


def test_emptied_cart_can_change_restaurant(cart):
    cart.change("D1")
    cart.change("D1", quantity=0, mode="set")
    assert cart.change("D5")["restaurant"]["id"] == "R2"


def test_cart_is_checked_again_when_the_profile_changes(cart, session):
    cart.change("D1")
    session.get(Dish, "D1").allergens = ["peanut"]
    session.commit()
    assert "contains peanut" in cart.view()["problem"]
    # A safe dish cannot join an unsafe cart, but the unsafe one can be removed.
    assert cart.refused("D2")["code"] == "allergen"
    assert cart.change("D1", quantity=0, mode="set")["problem"] is None


def test_bad_quantities_and_ids(cart):
    assert cart.send("D1", quantity=0).status_code == 422
    assert cart.send("D1", quantity=-1).status_code == 422
    assert cart.send("D1", quantity=51).status_code == 422
    cart.change("D1", quantity=50)
    assert cart.refused("D1")["code"] == "too_many"
    assert cart.refused("D999")["code"] == "dish_not_found"


def test_users_cannot_see_or_change_each_others_carts(cart, client):
    ravi = CartClient(client, "ravi@example.com")
    cart.change("D1")
    assert ravi.quantities() == {}
    assert ravi.refused("D1", quantity=0, mode="set")["code"] == "not_in_cart"
    ravi.change("D5")
    assert (cart.quantities(), ravi.quantities()) == ({"D1": 1}, {"D5": 1})
    assert client.get("/api/cart").status_code == 401


@pytest.fixture
def saved_user():
    """A user really saved to the database, so that separate connections can see it."""
    with Session(get_engine()) as setup:
        user = User(
            email="busy@example.com",
            profile=Profile(
                diet="veg", allergens=[], unverified_allergens=[], city="Pune",
                locality="City Centre", lat=18.5204, lng=73.8567,
            ),
        )  # fmt: skip
        setup.add_all([restaurant("R9", "Busy 9", "Healthy"), dish("D9", "R9", "Khichdi"), user])
        setup.commit()
        user_id = user.id
    yield user_id
    with Session(get_engine()) as cleanup:
        for table in (CartItem, Cart, Dish, Restaurant, Profile, User):
            cleanup.execute(delete(table))
        cleanup.commit()


def test_simultaneous_adds_are_all_counted(saved_user):
    def add_one(_):
        with Session(get_engine()) as session:
            change_cart(session, session.get(User, saved_user), CartChange(dish_id="D9"), NOON)

    with ThreadPoolExecutor(8) as pool:
        list(pool.map(add_one, range(24)))

    with Session(get_engine()) as session:
        result = view_cart(session, session.get(User, saved_user), NOON)
    assert result.items[0].quantity == 24
