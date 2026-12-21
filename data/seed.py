"""Load restaurants and dishes into the database. Safe to run again.

Run: uv run --env-file .env python -m data.seed
"""

import json
from datetime import time
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, TypeAdapter
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from api.allergens import TRACKED
from api.database import get_engine
from api.models import Base, Dish, Restaurant
from data.download_dataset import RAW_DIR


class StrictRow(BaseModel):
    # The dataset is untrusted: refuse missing, extra or wrongly typed fields.
    model_config = ConfigDict(extra="forbid", strict=True)


class RestaurantRow(StrictRow):
    id: str = Field(pattern=r"^R\d{3}$")
    name: str
    city: str
    cuisine: str
    description: str
    lat: float
    lng: float
    rating: float = Field(ge=0, le=5)
    open_hours: str = Field(pattern=r"^\d{2}:\d{2}-\d{2}:\d{2}$")
    is_open: bool
    price_band: int


class DishRow(StrictRow):
    id: str = Field(pattern=r"^D\d{4}$")
    restaurant_id: str
    name: str
    veg_type: Literal["veg", "egg", "nonveg"]
    jain_friendly: bool
    spice_level: int = Field(ge=0, le=5)
    allergens: list[str]
    price: int = Field(gt=0)
    prep_minutes: int = Field(gt=0)
    rating: float = Field(ge=0, le=5)


def seed(session: Session) -> tuple[int, int]:
    """Insert every row, updating those that already exist. Returns the counts."""
    restaurants = [restaurant_values(row) for row in read_rows("restaurants.json", RestaurantRow)]
    dishes = [dish_values(row) for row in read_rows("dishes.json", DishRow)]
    upsert(session, Restaurant, restaurants)
    upsert(session, Dish, dishes)
    session.commit()
    return len(restaurants), len(dishes)


def read_rows[Row: StrictRow](filename: str, row_type: type[Row]) -> list[Row]:
    path = RAW_DIR / filename
    if not path.exists():
        raise SystemExit(f"{path} is missing. Run: uv run python -m data.download_dataset")
    return TypeAdapter(list[row_type]).validate_python(json.loads(path.read_text("utf-8")))


def restaurant_values(row: RestaurantRow) -> dict:
    values = row.model_dump(exclude={"open_hours"})
    opens, closes = row.open_hours.split("-")
    return values | {"opens_at": time.fromisoformat(opens), "closes_at": time.fromisoformat(closes)}


def dish_values(row: DishRow) -> dict:
    unknown = set(row.allergens) - TRACKED
    if unknown:
        # Loading it would hide the allergen from the guardrails, so stop instead.
        raise ValueError(f"{row.id} has allergens we do not track: {sorted(unknown)}")
    return row.model_dump()


def upsert(session: Session, table: type[Base], rows: list[dict]) -> None:
    statement = insert(table)
    new_values = {column: statement.excluded[column] for column in rows[0] if column != "id"}
    session.execute(statement.on_conflict_do_update(index_elements=["id"], set_=new_values), rows)


if __name__ == "__main__":
    with Session(get_engine()) as session:
        restaurant_count, dish_count = seed(session)
    print(f"Loaded {restaurant_count} restaurants and {dish_count} dishes.")
