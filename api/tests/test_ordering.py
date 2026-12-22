from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta

import pytest
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from api.cart import change_cart
from api.config import IST
from api.database import get_engine
from api.errors import Refusal
from api.models import (
    Cart, CartItem, Dish, GuardrailEvent, Order, OrderEvent, OrderItem, OrderPreview, Profile,
    Restaurant, User,
)  # fmt: skip
from api.ordering import place_order, preview_order
from api.schemas import CartChange, PlaceOrderInput
from api.tests.test_cart import CartClient, menu  # noqa: F401  (menu is a fixture)
from api.tests.test_catalogue import dish, restaurant, set_clock

NOON = datetime(2026, 12, 22, 12, tzinfo=IST)


@pytest.fixture
def asha(client, menu):  # noqa: F811
    """A vegetarian in Pune with a peanut allergy and a ₹400 usual budget."""
    return OrderClient(client, "asha@example.com")


class OrderClient(CartClient):
    def preview(self):
        return self.client.post("/api/orders/preview", headers=self.headers)

    def place(self, confirmation_id, **acks):
        body = {"confirmation_id": confirmation_id, **acks}
        return self.client.post("/api/orders", json=body, headers=self.headers)

    def previewed(self, *dish_ids):
        for dish_id in dish_ids:
            self.change(dish_id)
        response = self.preview()
        assert response.status_code == 200, response.text
        return response.json()

    def refused(self, response):
        assert response.status_code == 409, response.text
        return response.json()["error"]["code"]


def test_preview_shows_everything_the_user_agrees_to(asha):
    preview = asha.previewed("D1", "D2")
    assert preview["confirmation_id"].startswith("cnf_")
    assert (preview["total"], preview["fees"], preview["eta_minutes"]) == (350, 0, 28)
    assert preview["delivery_address"] == {"locality": "City Centre", "city": "Pune"}
    assert [check["label"] for check in preview["checks"]] == ["Veg", "No peanut", "Usual budget ₹400"]
    assert all(check["passed"] for check in preview["checks"])
    assert preview["acknowledgement_required"] == []


def test_yes_places_the_order_and_starts_a_new_cart(asha, session):
    preview = asha.previewed("D1")
    response = asha.place(preview["confirmation_id"])
    assert response.status_code == 201, response.text
    order = response.json()
    assert (order["status"], order["total"], order["can_cancel"]) == ("PLACED", 200, True)
    assert order["items"][0]["name"] == "Masala Dosa"
    assert asha.view()["items"] == []
    assert session.scalar(select(func.count()).select_from(Order)) == 1


def test_empty_cart_cannot_be_previewed(asha):
    assert asha.refused(asha.preview()) == "empty_cart"


# --- place_order refuses everything except a valid, fresh, matching confirmation ---


def test_made_up_id(asha):
    asha.previewed("D1")
    assert asha.refused(asha.place("cnf_made_up")) == "confirmation_not_found"


def test_someone_elses_id(asha, client):
    preview = asha.previewed("D1")
    ravi = OrderClient(client, "ravi@example.com")
    ravi.change("D1")
    # Same answer as a made-up id, so ids cannot be probed.
    assert ravi.refused(ravi.place(preview["confirmation_id"])) == "confirmation_not_found"
    assert asha.place(preview["confirmation_id"]).status_code == 201


def test_reused_id(asha):
    preview = asha.previewed("D1")
    assert asha.place(preview["confirmation_id"]).status_code == 201
    asha.change("D1")
    assert asha.refused(asha.place(preview["confirmation_id"])) == "confirmation_used"


def test_expired_id(asha):
    preview = asha.previewed("D1")
    set_clock(12, minute=5)
    assert asha.refused(asha.place(preview["confirmation_id"])) == "confirmation_expired"


def test_cart_changed_after_preview(asha):
    preview = asha.previewed("D1")
    asha.change("D1")  # now two
    assert asha.refused(asha.place(preview["confirmation_id"])) == "cart_changed"
    asha.change("D1", quantity=1, mode="set")  # back to what was previewed
    assert asha.place(preview["confirmation_id"]).status_code == 201


def test_price_changed_after_preview(asha, session):
    preview = asha.previewed("D1")
    session.get(Dish, "D1").price = 1
    session.commit()
    assert asha.refused(asha.place(preview["confirmation_id"])) == "cart_changed"


def test_profile_changed_after_preview(asha, client):
    preview = asha.previewed("D1")
    profile = {"diet": "veg", "allergens": ["peanut"], "default_budget": 400,
               "city": "Pune", "locality": "Koregaon Park"}  # fmt: skip
    client.put("/api/profile", json=profile, headers=asha.headers)
    assert asha.refused(asha.place(preview["confirmation_id"])) == "cart_changed"


def test_restaurant_closed_after_preview(asha, session):
    preview = asha.previewed("D1")
    set_clock(12, minute=1)
    session.get(Restaurant, "R1").is_open = False
    session.commit()
    assert asha.refused(asha.place(preview["confirmation_id"])) == "closed"
    rules = session.scalars(select(GuardrailEvent.tool)).all()
    assert rules == ["place_order"]


def test_dish_became_unsafe_after_preview(asha, session):
    preview = asha.previewed("D1")
    session.get(Dish, "D1").allergens = ["peanut"]
    session.commit()
    # The hash is built from what the user saw, not allergens, so the guardrail catches this.
    assert asha.refused(asha.place(preview["confirmation_id"])) == "allergen"


# --- Totals that need the user's explicit confirmation ---


def test_over_2000_needs_the_exact_total(asha, client):
    ravi = OrderClient(client, "ravi@example.com")  # sign_up gives a ₹400 budget, so remove it
    profile = {"diet": "veg", "allergens": [], "default_budget": None,
               "city": "Pune", "locality": "City Centre"}  # fmt: skip
    client.put("/api/profile", json=profile, headers=ravi.headers)
    ravi.change("D1", quantity=11)
    preview = ravi.preview().json()
    assert preview["total"] == 2200
    assert preview["acknowledgement_required"][0].startswith("acknowledged_total")

    confirmation = preview["confirmation_id"]
    assert ravi.refused(ravi.place(confirmation)) == "total_not_acknowledged"
    assert ravi.refused(ravi.place(confirmation, acknowledged_total=2000)) == "total_not_acknowledged"
    # The refusals did not use up the preview.
    assert ravi.place(confirmation, acknowledged_total=2200).status_code == 201


def test_over_usual_budget_needs_the_exact_total(asha):
    preview = asha.previewed("D1", "D2", "D1")
    assert preview["total"] == 550
    assert [c["passed"] for c in preview["checks"] if c["label"].startswith("Usual")] == [False]
    assert asha.refused(asha.place(preview["confirmation_id"])) == "total_not_acknowledged"
    assert asha.place(preview["confirmation_id"], acknowledged_total=550).status_code == 201


def test_untracked_allergy_needs_the_risk_accepted(client, menu):  # noqa: F811
    from api.tests.test_auth import bearer, sign_up

    signed_up = sign_up(client, email="meera@example.com", allergens=["fish"], locality="City Centre")
    meera = OrderClient.__new__(OrderClient)
    meera.client, meera.headers = client, bearer(signed_up.json()["access_token"])
    preview = meera.previewed("D1")
    assert preview["unverified_allergens"] == ["fish"]
    confirmation = preview["confirmation_id"]
    assert meera.refused(meera.place(confirmation)) == "allergy_risk_not_acknowledged"
    accepted = meera.place(confirmation, acknowledged_unverified_allergens=["fish"])
    assert accepted.status_code == 201


# --- Two "yes" at the same moment ---


@pytest.fixture
def saved_user():
    with Session(get_engine()) as setup:
        user = User(
            email="twice@example.com",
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
        for table in (OrderEvent, OrderItem, Order, OrderPreview, CartItem, Cart, GuardrailEvent,
                      Dish, Restaurant, Profile, User):  # fmt: skip
            cleanup.execute(delete(table))
        cleanup.commit()


def test_one_confirmation_places_one_order_even_when_sent_twice_at_once(saved_user):
    with Session(get_engine()) as session:
        user = session.get(User, saved_user)
        change_cart(session, user, CartChange(dish_id="D9"), NOON)
        confirmation = preview_order(session, user, NOON).confirmation_id

    def place(_):
        with Session(get_engine()) as session:
            try:
                place_order(session, session.get(User, saved_user), PlaceOrderInput(confirmation_id=confirmation), NOON)
                return "placed"
            except Refusal as refusal:
                return refusal.code

    with ThreadPoolExecutor(6) as pool:
        results = sorted(pool.map(place, range(6)))
    assert results == ["confirmation_used"] * 5 + ["placed"]


# --- After the order ---


def test_status_moves_with_time(asha):
    order = asha.place(asha.previewed("D1")["confirmation_id"]).json()
    seen = []
    for minute, second in [(0, 29), (0, 30), (1, 30), (3, 0), (5, 0), (59, 0)]:
        set_clock(12, minute=minute, second=second)
        tracked = asha.client.get(f"/api/orders/{order['order_id']}", headers=asha.headers).json()
        seen.append(tracked["status"])
    assert seen == ["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED", "DELIVERED"]
    assert all(step["reached"] for step in tracked["timeline"])


def test_history_is_saved_once(asha, session):
    order = asha.place(asha.previewed("D1")["confirmation_id"]).json()
    set_clock(12, minute=2)
    for _ in range(3):
        asha.client.get(f"/api/orders/{order['order_id']}", headers=asha.headers)
    statuses = session.scalars(select(OrderEvent.status).order_by(OrderEvent.occurred_at)).all()
    assert statuses == ["PLACED", "ACCEPTED", "PREPARING"]


def cancel(client, order_id):
    return client.client.post(f"/api/orders/{order_id}/cancel", headers=client.headers)


def test_cancel_before_cooking(asha):
    order = asha.place(asha.previewed("D1")["confirmation_id"]).json()
    set_clock(12, second=45)  # ACCEPTED
    cancelled = cancel(asha, order["order_id"]).json()
    assert (cancelled["status"], cancelled["can_cancel"]) == ("CANCELLED", False)
    set_clock(12, minute=10)
    tracked = asha.client.get(f"/api/orders/{order['order_id']}", headers=asha.headers).json()
    assert tracked["status"] == "CANCELLED"
    assert [s["status"] for s in tracked["timeline"] if s["reached"]] == ["PLACED", "ACCEPTED", "CANCELLED"]
    assert asha.refused(cancel(asha, order["order_id"])) == "too_late_to_cancel"


def test_cannot_cancel_once_preparing(asha):
    order = asha.place(asha.previewed("D1")["confirmation_id"]).json()
    set_clock(12, minute=2)
    assert asha.refused(cancel(asha, order["order_id"])) == "too_late_to_cancel"


def test_orders_are_private(asha, client):
    order = asha.place(asha.previewed("D1")["confirmation_id"]).json()
    ravi = OrderClient(client, "ravi@example.com")
    path = f"/api/orders/{order['order_id']}"
    assert ravi.refused(client.get(path, headers=ravi.headers)) == "order_not_found"
    assert ravi.refused(cancel(ravi, order["order_id"])) == "order_not_found"
    assert client.get("/api/orders", headers=ravi.headers).json() == []
    assert ravi.refused(client.get("/api/orders/not-a-uuid", headers=ravi.headers)) == "order_not_found"
    assert asha.client.get(path, headers=asha.headers).json()["status"] == "PLACED"
