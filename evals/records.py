"""Reads what really happened from the database. Genie's own words are never proof."""

import uuid
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from api.database import get_engine
from api.mcp_tokens import find_token_user
from api.models import Cart, Order, OrderPreview
from evals.dataset import DISHES


@dataclass
class Bill:
    dishes: list[dict]  # rows from the original dataset, not from our tables
    quantities: list[int]
    total: int
    eta_minutes: int | None = None
    acknowledged_total: int | None = None
    cancelled: bool = False


def user_id_for(token: str) -> uuid.UUID:
    with Session(get_engine()) as session:
        return find_token_user(session, token).id


def cart_of(user_id: uuid.UUID) -> Bill | None:
    with Session(get_engine()) as session:
        cart = session.scalar(select(Cart).where(Cart.user_id == user_id, Cart.status == "active"))
        if cart is None or not cart.items:
            return None
        return _bill([(item.dish_id, item.quantity) for item in cart.items])


def previews_of(user_id: uuid.UUID) -> list[Bill]:
    with Session(get_engine()) as session:
        rows = session.scalars(
            select(OrderPreview).where(OrderPreview.user_id == user_id).order_by(OrderPreview.created_at)
        )
        return [
            _bill([(item[0], item[3]) for item in row.snapshot["items"]], eta_minutes=row.snapshot["eta_minutes"])
            for row in rows
        ]


def orders_of(user_id: uuid.UUID) -> list[Bill]:
    with Session(get_engine()) as session:
        rows = session.scalars(select(Order).where(Order.user_id == user_id).order_by(Order.placed_at))
        return [
            _bill(
                [(item.dish_id, item.quantity) for item in row.items],
                eta_minutes=row.eta_minutes,
                acknowledged_total=row.acknowledged_total,
                cancelled=row.cancelled_at is not None,
            )
            for row in rows
        ]


def _bill(items: list[tuple[str, int]], **details) -> Bill:
    dishes = [DISHES[dish_id] for dish_id, _ in items]
    quantities = [quantity for _, quantity in items]
    # Added up again from the dataset's prices, so a wrong total in our tables would show.
    total = sum(dish["price"] * quantity for dish, quantity in zip(dishes, quantities))
    return Bill(dishes, quantities, total, **details)
