"""REST routes for restaurants and menus."""

from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status

from api.auth_routes import CurrentUser, DbSession
from api.catalogue import get_menu, search_restaurants
from api.opening_hours import current_time
from api.schemas import MenuOutput, SearchFilters, SearchOutput

router = APIRouter(prefix="/api/restaurants")
Now = Annotated[datetime, Depends(current_time)]


@router.get("")
def search(
    filters: Annotated[SearchFilters, Query()], user: CurrentUser, session: DbSession, now: Now
) -> SearchOutput:
    return search_restaurants(session, user.profile, filters, now)


@router.get("/{restaurant_id}/menu")
def menu(restaurant_id: str, user: CurrentUser, session: DbSession, now: Now) -> MenuOutput:
    found = get_menu(session, user.profile, restaurant_id, now)
    if found is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "There is no restaurant with that id.")
    return found
