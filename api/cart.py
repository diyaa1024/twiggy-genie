"""The user's cart. It lives on the server, so every client sees the same one.

No function takes a cart id: the cart always comes from the logged-in user, so there
is no id to guess.
"""

from datetime import datetime

from sqlalchemy import select, text
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from api.catalogue import eta_from, restaurant_fields
from api.config import MAX_QUANTITY
from api.errors import Refusal
from api.guardrails import cart_total, check_cart, record_block
from api.models import Cart, CartItem, Dish, Restaurant, User
from api.schemas import CartChange, CartItemOutput, CartOutput, RestaurantOutput


def view_cart(session: Session, user: User, now: datetime) -> CartOutput:
    cart = session.scalar(active_cart(user))
    if cart is None or not cart.items:
        return CartOutput(
            restaurant=None,
            items=[],
            total=0,
            max_total=cart.max_total if cart else None,
            over_default_budget_by=None,
            eta_minutes=None,
            problem=None,
            cannot_verify=user.profile.unverified_allergens,
        )

    profile = user.profile
    quantities = quantities_in(cart)
    total = cart_total(quantities)
    budget = profile.default_budget
    block = check_cart(cart.restaurant, quantities, cart.max_total, profile, now)
    return CartOutput(
        restaurant=RestaurantOutput(**restaurant_fields(cart.restaurant, profile, now)),
        items=[item_output(dish, quantity) for dish, quantity in quantities.items()],
        total=total,
        max_total=cart.max_total,
        over_default_budget_by=total - budget if budget and total > budget else None,
        eta_minutes=eta_from(
            cart.restaurant, max(dish.prep_minutes for dish in quantities), profile
        ),
        problem=block.reason if block else None,
        cannot_verify=profile.unverified_allergens,
    )


def change_cart(session: Session, user: User, change: CartChange, now: datetime) -> CartOutput:
    """Add, change or remove one dish. Raises Refusal and changes no items if not allowed."""
    dish = session.get(Dish, change.dish_id)
    if dish is None:
        raise Refusal(
            "dish_not_found",
            f"There is no dish with the id {change.dish_id!r}.",
            "Use a dish id from search_restaurants or get_menu.",
        )

    cart = _lock_cart(session, user, dish.restaurant)
    if change.max_total is not None:
        # Kept even if this change is refused. Otherwise, after "₹343 is over ₹300",
        # the next try could forget the limit and go through.
        cart.max_total = change.max_total

    try:
        quantities = _after_change(cart, dish, change)
        # Removing a dish is always allowed, even if the rest of the cart has a problem.
        if change.quantity > 0:
            block = check_cart(dish.restaurant, quantities, cart.max_total, user.profile, now)
            if block:
                record_block(session, user, "add_to_cart", dish.restaurant, block)
                raise Refusal(block.rule, block.reason)
    except Refusal:
        session.commit()  # saves the limit and the log entry; the items are untouched
        raise

    _save_quantities(cart, quantities)
    if quantities:
        cart.restaurant = dish.restaurant
    session.commit()
    return view_cart(session, user, now)


def _after_change(cart: Cart, dish: Dish, change: CartChange) -> dict[Dish, int]:
    """What the cart would hold after this change. Does not modify the cart."""
    quantities = {} if change.start_new_cart else quantities_in(cart)

    if quantities and cart.restaurant_id != dish.restaurant_id:
        raise Refusal(
            "different_restaurant",
            f"The cart has dishes from {cart.restaurant.name}, "
            f"but {dish.name} is from {dish.restaurant.name}.",
            "An order comes from one restaurant. Ask the user before sending "
            "start_new_cart=true, because it empties the cart.",
        )

    current = quantities.get(dish, 0)
    wanted = change.quantity if change.mode == "set" else current + change.quantity
    if wanted > MAX_QUANTITY:
        raise Refusal(
            "too_many",
            f"That would be {wanted} of {dish.name}. The most is {MAX_QUANTITY}.",
            "Check the quantity with the user.",
        )
    if wanted == 0:
        if current == 0:
            raise Refusal(
                "not_in_cart", f"{dish.name} is not in the cart.", "Use view_cart to see what is."
            )
        del quantities[dish]
    else:
        quantities[dish] = wanted
    return quantities


def active_cart(user: User):
    return select(Cart).where(Cart.user_id == user.id, Cart.status == "active")


def _lock_cart(session: Session, user: User, restaurant: Restaurant) -> Cart:
    """The user's active cart, created if needed, locked until we commit.

    The lock makes simultaneous changes take turns. Without it, two "add one" calls
    could both read 1 and both save 2.
    """
    create_if_missing = (
        insert(Cart)
        .values(user_id=user.id, restaurant_id=restaurant.id)
        .on_conflict_do_nothing(
            index_elements=["user_id"], index_where=text("status = 'active'")
        )
    )
    session.execute(create_if_missing)
    locked = active_cart(user).with_for_update().execution_options(populate_existing=True)
    return session.scalars(locked).one()


def quantities_in(cart: Cart) -> dict[Dish, int]:
    return {item.dish: item.quantity for item in sorted(cart.items, key=lambda i: i.dish_id)}


def _save_quantities(cart: Cart, quantities: dict[Dish, int]) -> None:
    items = {item.dish: item for item in cart.items}
    for dish, item in items.items():
        if dish not in quantities:
            cart.items.remove(item)
    for dish, quantity in quantities.items():
        if dish in items:
            items[dish].quantity = quantity
        else:
            cart.items.append(CartItem(dish=dish, quantity=quantity))


def item_output(dish: Dish, quantity: int) -> CartItemOutput:
    return CartItemOutput(
        dish_id=dish.id,
        name=dish.name,
        veg_type=dish.veg_type,
        spice_level=dish.spice_level,
        allergens=dish.allergens,
        unit_price=dish.price,
        quantity=quantity,
        line_total=dish.price * quantity,
    )
