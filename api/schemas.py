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
