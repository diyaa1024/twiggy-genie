"""Order status, tracking and cancelling.

There is no background worker moving orders along. The status is worked out from
how long ago the order was placed, so it is always right, even after a restart, and
the host needs nothing running between requests.
"""

import uuid
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from api.config import CANCELLABLE, ORDER_TIMELINE
from api.errors import Refusal
from api.models import Order, OrderEvent, Restaurant, User
from api.schemas import CartItemOutput, DeliveryAddress, OrderOutput, TimelineStep

def _not_found() -> Refusal:
    # A fresh exception each time: re-raising one shared object would pile up tracebacks.
    return Refusal(
        "order_not_found",
        "There is no order with that id on this account.",
        "Leave order_id empty to get the most recent order.",
    )


def status_at(order: Order, now: datetime) -> str:
    if order.cancelled_at is not None:
        return "CANCELLED"
    elapsed = (now - order.placed_at).total_seconds()
    return [status for status, starts_after in ORDER_TIMELINE if elapsed >= starts_after][-1]


def find_order(session: Session, user: User, order_id: str | None, lock: bool = False) -> Order:
    """This user's order with that id, or their latest one. Never someone else's."""
    statement = select(Order).where(Order.user_id == user.id)
    if order_id is None:
        statement = statement.order_by(Order.placed_at.desc()).limit(1)
    else:
        try:
            statement = statement.where(Order.id == uuid.UUID(order_id))
        except ValueError:
            raise _not_found()
    if lock:
        statement = statement.with_for_update()
    order = session.scalar(statement)
    if order is None:
        raise _not_found()
    return order


def track_order(session: Session, user: User, order_id: str | None, now: datetime) -> OrderOutput:
    order = find_order(session, user, order_id)
    _record_history(session, order, now)
    session.commit()
    return order_output(session, order, now)


def cancel_order(session: Session, user: User, order_id: str | None, now: datetime) -> OrderOutput:
    # Locked, so a cancel and a second cancel cannot both succeed.
    order = find_order(session, user, order_id, lock=True)
    _record_history(session, order, now)
    status = status_at(order, now)
    if status not in CANCELLABLE:
        raise Refusal(
            "too_late_to_cancel",
            f"The order is {status.replace('_', ' ').lower()}, so it can no longer be cancelled.",
            "Orders can only be cancelled before the restaurant starts preparing them.",
        )
    order.cancelled_at = now
    session.add(OrderEvent(order_id=order.id, status="CANCELLED", occurred_at=now))
    session.commit()
    return order_output(session, order, now)


def list_orders(session: Session, user: User, now: datetime, limit: int = 20) -> list[OrderOutput]:
    statement = (
        select(Order).where(Order.user_id == user.id).order_by(Order.placed_at.desc()).limit(limit)
    )
    return [order_output(session, order, now) for order in session.scalars(statement)]


def order_output(session: Session, order: Order, now: datetime) -> OrderOutput:
    status = status_at(order, now)
    return OrderOutput(
        order_id=str(order.id),
        status=status,
        restaurant_id=order.restaurant_id,
        restaurant_name=session.get(Restaurant, order.restaurant_id).name,
        items=[
            CartItemOutput(
                dish_id=item.dish_id,
                name=item.dish_name,
                veg_type=item.dish.veg_type,
                spice_level=item.dish.spice_level,
                allergens=item.dish.allergens,
                unit_price=item.unit_price,
                quantity=item.quantity,
                line_total=item.unit_price * item.quantity,
            )
            for item in sorted(order.items, key=lambda item: item.dish_id)
        ],
        total=order.total,
        placed_at=order.placed_at,
        estimated_delivery_at=order.placed_at + timedelta(minutes=order.eta_minutes),
        delivery_address=DeliveryAddress(**order.delivery_address),
        timeline=_timeline(order, now),
        can_cancel=status in CANCELLABLE,
    )


def _timeline(order: Order, now: datetime) -> list[TimelineStep]:
    steps = []
    for status, starts_after in ORDER_TIMELINE:
        at = order.placed_at + timedelta(seconds=starts_after)
        # A cancelled order never reaches the later steps.
        reached = at <= now and (order.cancelled_at is None or at <= order.cancelled_at)
        steps.append(TimelineStep(status=status, at=at, reached=reached))
    if order.cancelled_at is not None:
        steps.append(TimelineStep(status="CANCELLED", at=order.cancelled_at, reached=True))
    return steps


def _record_history(session: Session, order: Order, now: datetime) -> None:
    """Save the steps reached so far, for the order's history. Repeats are ignored."""
    for step in _timeline(order, now):
        if step.reached and step.status != "CANCELLED":
            session.execute(
                insert(OrderEvent)
                .values(order_id=order.id, status=step.status, occurred_at=step.at)
                .on_conflict_do_nothing()
            )
