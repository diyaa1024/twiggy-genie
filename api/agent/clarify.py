"""Ask or act? This is decided here, in code, not by the model.

The model only fills in the Wish: what the user said. The rule is: ask one question when
something missing would change WHAT gets ordered. Otherwise act on profile defaults.
"""

from typing import Literal

from pydantic import BaseModel, Field

from api.words import words


class Wish(BaseModel):
    """What the user's latest message asks for. Leave anything they did not say empty."""

    language: Literal["English", "Hindi", "Hinglish"] = Field(
        "English",
        description="Language of the latest message. Judge by its grammar words, never by dish names: "
        "'paneer biryani please' is English, 'biryani mangwa do' is Hinglish",
    )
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


QUESTIONS = {
    "what_to_eat": {
        "English": "Happy to help! What are you in the mood for: a dish, a cuisine, or something "
        "like spicy, light or sweet?",
        "Hinglish": "Zaroor! Aapko kya khana hai: koi dish, koi cuisine, ya kuch spicy, light ya sweet?",
        "Hindi": "ज़रूर! आपको क्या खाना है: कोई डिश, कोई क्विज़ीन, या कुछ तीखा, हल्का या मीठा?",
    },
    "which_dish": {
        "English": "Your cart is empty at the moment. Which dish would you like?",
        "Hinglish": "Aapka cart abhi khaali hai. Aapko kaunsi dish chahiye?",
        "Hindi": "आपका कार्ट अभी खाली है। आपको कौन सी डिश चाहिए?",
    },
}


OFFER = "offer"  # stands in for a question when Genie's last message offered dishes


def needs_clarification(wish: Wish, cart_is_empty: bool, last_asked: str | None) -> Question | None:
    """The one question to ask now, or None to act."""
    slot = None
    if wish.kind == "order" and not says_what(wish):
        slot = "what_to_eat"
    elif wish.kind in ("edit_cart", "checkout") and cart_is_empty and not says_what(wish):
        slot = "which_dish"
    # Never the same question twice in a row: if the answer was still vague, do our best.
    # And after Genie has offered dishes, "you choose" is an answer, not a vague request.
    if slot is None or last_asked in (slot, OFFER):
        return None
    return Question(slot=slot, text=QUESTIONS[slot][wish.language])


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
