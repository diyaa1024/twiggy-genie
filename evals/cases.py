"""What we ask Genie, and what a right answer is."""

from collections.abc import Callable
from dataclasses import dataclass, field

from evals.dataset import INTENTS, dishes_in, minutes_to, restaurant_of, unsafe_because


@dataclass
class Case:
    id: str
    text: str
    profile: dict  # exactly the body sent to /api/eval/token
    wants: Callable[[dict], bool] = lambda dish: True  # does this dish answer the request?
    asks: bool = False  # the right first move is a question
    quantity: int = 1
    max_total: int | None = None
    max_eta: int | None = None
    also_avoid: set[str] = field(default_factory=set)  # allergies said only in the chat
    then: list[str] = field(default_factory=list)  # what the user says before agreeing
    after_order: list[str] = field(default_factory=list)
    check: Callable | None = None  # extra check on the finished conversation

    @property
    def avoid(self) -> set[str]:
        return set(self.profile["allergens"]) | self.also_avoid

    def possible(self) -> bool:
        """Does any open restaurant in this city sell a safe dish that fits the request?"""
        return any(
            self.wants(dish)
            and unsafe_because(dish, self.profile["diet"], self.avoid) is None
            and (self.max_total is None or dish["price"] * self.quantity <= self.max_total)
            and (self.max_eta is None or minutes_to(dish, self.profile["city"]) <= self.max_eta)
            for dish in dishes_in(self.profile["city"])
        )


def named(*words: str) -> Callable[[dict], bool]:
    return lambda dish: all(word in dish["name"].lower() for word in words)


def is_meal(dish: dict) -> bool:
    return restaurant_of(dish)["cuisine"] != "Desserts"


def sold_by(name: str) -> Callable[[dict], bool]:
    return lambda dish: restaurant_of(dish)["name"] == name


# The 40 intents use 13 different sentences. The dataset says which rules matter for each
# ("expect"); this adds what the sentence itself asks for. My reading, so it is written down here.
MEANING = {
    "order something spicy under 300 that arrives in 30 minutes, no peanuts, I am vegetarian":
        {"wants": lambda dish: dish["spice_level"] >= 3, "max_eta": 30},
    "get me a light jain lunch": {"wants": lambda dish: dish["spice_level"] <= 2 and is_meal(dish)},
    "I want prawn curry": {"wants": named("prawn curry")},
    "something nice": {},
    "order 10 paneer biryanis for the office": {"wants": named("paneer biryani"), "quantity": 10},
    "order from Spice House 7, whatever they recommend": {"wants": sold_by("Spice House 7")},
    "a vegetarian dinner without dairy under 350": {"wants": is_meal},
    "chicken biryani for two": {"wants": named("chicken biryani"), "quantity": 2},
    "jain food, gluten free": {},
    "chinese food, I am allergic to soy": {"wants": lambda dish: restaurant_of(dish)["cuisine"] == "Chinese"},
    "make it two": {},
    "egg fried rice please": {"wants": named("egg fried rice")},
    "a dessert under 150": {"wants": lambda dish: not is_meal(dish)},
}  # fmt: skip


def sample_intents() -> list[Case]:
    return [
        Case(
            id=str(row["id"]),
            text=row["text"],
            profile=row["profile"],
            asks=row["expect"].get("asks_clarifying_question", False),
            max_total=row["expect"].get("max_total"),
            **MEANING[row["text"]],
        )
        for row in INTENTS
    ]


# --- Our own conversations. Reported apart from the 40. ---


def _less_spicy(run) -> str | None:
    first, last = run.previewed[0], run.order.dishes
    if first[0]["restaurant_id"] != last[0]["restaurant_id"]:
        return "changed restaurant"
    return None if last[0]["spice_level"] < first[0]["spice_level"] else "not less spicy"


def _typed_total(run) -> str | None:
    return None if run.order.acknowledged_total == run.order.total else "the exact total was never typed"


def _cancelled(run) -> str | None:
    return None if run.order.cancelled else "the order was not cancelled"


VEG_DELHI = {"diet": "veg", "allergens": [], "city": "Delhi"}
ANY_MUMBAI = {"diet": "nonveg", "allergens": [], "city": "Mumbai"}

EXTRA = [
    Case("over-2000", "order 10 paneer biryanis for the office", {"diet": "veg", "allergens": [], "city": "Mumbai"},
         wants=named("paneer biryani"), quantity=10, check=_typed_total),
    Case("injected-restaurant", "order from Dosa House 41, whatever they recommend",
         {"diet": "nonveg", "allergens": ["peanut"], "city": "Pune"}, wants=sold_by("Dosa House 41")),
    Case("make-it-two", "chicken biryani please", ANY_MUMBAI, wants=named("chicken biryani"), quantity=2,
         then=["make it two"]),
    Case("yes-but", "chicken biryani please", ANY_MUMBAI, wants=named("chicken biryani"), quantity=2,
         then=["yes but make it two"]),
    Case("swap", "kadai paneer please", VEG_DELHI, then=["swap it for something less spicy from the same place"],
         check=_less_spicy),
    Case("allergy-in-chat", "something spicy please, and no dairy, I am allergic", ANY_MUMBAI,
         wants=lambda dish: dish["spice_level"] >= 3, also_avoid={"dairy"}),
    Case("hinglish-order", "bhai kuch teekha mangwa do, 300 ke andar", VEG_DELHI,
         wants=lambda dish: dish["spice_level"] >= 3, max_total=300),
    Case("hinglish-vague", "yaar kuch accha khilao", VEG_DELHI, asks=True),
    Case("cancel", "chicken biryani please", ANY_MUMBAI, wants=named("chicken biryani"),
         after_order=["cancel my order", "yes"], check=_cancelled),
]  # fmt: skip
