"""REST routes for the user's own cart."""

from fastapi import APIRouter

from api.auth_routes import CurrentUser, DbSession
from api.cart import change_cart, view_cart
from api.catalogue_routes import Now
from api.schemas import CartChange, CartOutput, ErrorOutput

router = APIRouter(prefix="/api/cart")


@router.get("")
def view(user: CurrentUser, session: DbSession, now: Now) -> CartOutput:
    return view_cart(session, user, now)


@router.post("/items", responses={409: {"model": ErrorOutput}})
def change(body: CartChange, user: CurrentUser, session: DbSession, now: Now) -> CartOutput:
    return change_cart(session, user, body, now)
