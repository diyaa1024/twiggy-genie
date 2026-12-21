"""Shapes of the JSON that the API accepts and returns."""

from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

Diet = Literal["veg", "jain", "eggetarian", "nonveg"]

# A light check for typos. Only sending an email could prove that it is real.
Email = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, to_lower=True, max_length=254, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
    ),
]
# Letters, spaces and hyphens only. This text is shown to AI models later, so it
# must not have room for a sentence of instructions.
AllergyWord = Annotated[
    str, StringConstraints(strip_whitespace=True, max_length=30, pattern=r"^[A-Za-z][A-Za-z _-]*$")
]


class ProfileInput(BaseModel):
    diet: Diet
    allergens: list[AllergyWord] = Field(default=[], max_length=20)
    default_budget: int | None = Field(default=None, gt=0, le=100_000)
    city: str
    locality: str


class SignUpInput(BaseModel):
    email: Email
    password: str = Field(min_length=8, max_length=128)
    profile: ProfileInput


class LoginInput(BaseModel):
    email: Email
    password: str = Field(max_length=128)


class LoginOutput(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"


class ProfileOutput(BaseModel):
    email: str
    diet: Diet
    allergens: list[str]
    unverified_allergens: list[str]
    default_budget: int | None
    city: str
    locality: str


# --- Restaurants and menus ---


class SearchFilters(BaseModel):
    query: str | None = Field(
        default=None, max_length=100, description="Words in the dish name or cuisine"
    )
    restaurant_name: str | None = Field(default=None, max_length=100)
    cuisine: str | None = Field(default=None, max_length=50)
    veg_only: bool = False
    max_price: int | None = Field(default=None, gt=0, description="Highest price for one dish")
    min_rating: float | None = Field(default=None, ge=0, le=5, description="Restaurant rating")
    max_eta_minutes: int | None = Field(default=None, gt=0)
    min_spice: int | None = Field(default=None, ge=0, le=5)
    max_spice: int | None = Field(default=None, ge=0, le=5)
    limit: int = Field(default=10, ge=1, le=20)


class DishOutput(BaseModel):
    id: str
    name: str
    veg_type: Literal["veg", "egg", "nonveg"]
    jain_friendly: bool
    spice_level: int
    allergens: list[str] | None
    price: int
    rating: float
    eta_minutes: int | None = Field(description="Null if this restaurant is in another city")
    allowed_for_you: bool
    blocked_reason: str | None
    cannot_verify: list[str] = Field(
        description="Your allergies that restaurants do not declare, so we cannot check them"
    )


class RestaurantOutput(BaseModel):
    id: str
    name: str
    city: str
    cuisine: str
    rating: float
    price_band: int
    open_hours: str
    accepting_orders: bool
    closed_reason: str | None
    delivers_to_you: bool


class SearchResult(RestaurantOutput):
    fastest_eta_minutes: int
    matching_dish_count: int = Field(description="Dishes that fit the search and are safe for you")
    top_dishes: list[DishOutput] = Field(description="The best-rated matching dishes")


class SearchOutput(BaseModel):
    restaurants: list[SearchResult]
    total_restaurants: int = Field(description="How many matched, including any beyond the limit")
    hidden_dish_count: int = Field(
        description="Dishes that fit the search but are not allowed for you"
    )
    hidden_reasons: list[str]


class MenuOutput(BaseModel):
    restaurant: RestaurantOutput
    dishes: list[DishOutput]


# --- Eval tokens: this shape is fixed by the assignment ---


class EvalTokenInput(BaseModel):
    diet: Diet
    allergens: list[AllergyWord] = Field(default=[], max_length=20)
    city: str
    budget: int | None = Field(default=None, gt=0, le=100_000)


class EvalTokenOutput(BaseModel):
    token: str
