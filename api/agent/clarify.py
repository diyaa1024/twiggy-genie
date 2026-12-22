"""Ask or act? This is decided here, in code, not by the model.

The model only fills in the Wish: what the user said. The rule is: ask one question when
something missing would change WHAT gets ordered. Otherwise act on profile defaults.
"""

from typing import Literal

from pydantic import BaseModel, Field

from api.words import words


class Wish(BaseModel):
    """What the user's latest message asks for. Leave anything they did not say empty."""

    kind: Literal["order", "edit_cart", "checkout", "show_cart", "track", "cancel_order", "other"] = Field(
        description="order: wants food, however vaguely ('something nice', 'I am hungry'), or accepts "
        "a dish Genie suggested. edit_cart: change something already chosen or 'make it two'. "
        "checkout: wants to order what is in the cart. other: only greetings and questions."
    )
    dish_or_cuisine: str | None = Field(None, description="A named dish, ingredient, course or cuisine")
    restaurant: str | None = Field(None, description="A named restaurant")
    preferences: list[str] = Field(
        [],
        description="Concrete wishes that narrow the choice: spicy, light, jain, gluten free, no dairy. "
        "NOT vague words such as nice, good, tasty, something, anything.",
    )
    avoid_allergens: list[str] = Field([], description="Foods the user says they cannot have: 'soy'")
    veg_only: bool = Field(False, description="True only if they say vegetarian, veg or jain")
    max_total: int | None = Field(None, gt=0, description="Spending limit in rupees, only if stated")
    max_eta_minutes: int | None = Field(None, gt=0, description="Delivery time limit, only if stated")


class Question(BaseModel):
    slot: Literal["what_to_eat", "which_dish"]
    text: str


def needs_clarification(wish: Wish, cart_is_empty: bool, last_asked: str | None) -> Question | None:
    """The one question to ask now, or None to act."""
    question = None
    if wish.kind == "order" and not says_what(wish):
        question = Question(
            slot="what_to_eat",
            text="Happy to help! What are you in the mood for: a dish, a cuisine, or something "
            "like spicy, light or sweet?",
        )
    elif wish.kind in ("edit_cart", "checkout") and cart_is_empty and not says_what(wish):
        question = Question(
            slot="which_dish", text="Your cart is empty at the moment. Which dish would you like?"
        )
    # Never the same question twice in a row: if the answer was still vague, do our best.
    if question and question.slot == last_asked:
        return None
    return question


# Words that sound like a preference but do not narrow the choice.
VAGUE = {"nice", "good", "tasty", "yummy", "something", "anything", "food", "accha", "kuch", "best"}


def says_what(wish: Wish) -> bool:
    preferences = [p for p in wish.preferences if not words(p) <= VAGUE]
    return bool(
        wish.dish_or_cuisine
        or wish.restaurant
        or preferences
        or wish.avoid_allergens
        or wish.veg_only
        or wish.max_total
        or wish.max_eta_minutes
    )
