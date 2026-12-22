"""REST routes for the user's own orders."""

from fastapi import APIRouter, status

from api.auth_routes import CurrentUser, DbSession
from api.catalogue_routes import Now
from api.orders import cancel_order, list_orders, order_output, track_order
from api.ordering import place_order, preview_order
from api.schemas import ErrorOutput, OrderOutput, PlaceOrderInput, PreviewOutput

router = APIRouter(prefix="/api/orders", responses={409: {"model": ErrorOutput}})


@router.post("/preview")
def preview(user: CurrentUser, session: DbSession, now: Now) -> PreviewOutput:
    return preview_order(session, user, now)


@router.post("", status_code=status.HTTP_201_CREATED)
def place(body: PlaceOrderInput, user: CurrentUser, session: DbSession, now: Now) -> OrderOutput:
    order = place_order(session, user, body, now)
    return order_output(session, order, now)


@router.get("")
def history(user: CurrentUser, session: DbSession, now: Now) -> list[OrderOutput]:
    return list_orders(session, user, now)


@router.get("/{order_id}")
def track(order_id: str, user: CurrentUser, session: DbSession, now: Now) -> OrderOutput:
    return track_order(session, user, order_id, now)


@router.post("/{order_id}/cancel")
def cancel(order_id: str, user: CurrentUser, session: DbSession, now: Now) -> OrderOutput:
    return cancel_order(session, user, order_id, now)
