"""Database tables. docs/DATA_MODEL.md explains why each one exists."""

import uuid
from datetime import datetime, time

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    MetaData,
    String,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    # Predictable constraint names, so later migrations can refer to them.
    metadata = MetaData(
        naming_convention={
            "ix": "ix_%(table_name)s_%(column_0_name)s",
            "uq": "uq_%(table_name)s_%(column_0_name)s",
            "ck": "ck_%(table_name)s_%(constraint_name)s",
            "fk": "fk_%(table_name)s_%(column_0_name)s",
            "pk": "pk_%(table_name)s",
        }
    )
    type_annotation_map = {
        datetime: DateTime(timezone=True),
        list[str]: ARRAY(String),
        dict: JSONB,
    }


# --- People ---


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(unique=True)
    # Null for users made by /api/eval/token: they have a token but cannot log in.
    password_hash: Mapped[str | None]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())

    profile: Mapped["Profile"] = relationship(back_populates="user")


class Profile(Base):
    __tablename__ = "profiles"
    __table_args__ = (
        CheckConstraint("diet IN ('veg', 'jain', 'eggetarian', 'nonveg')", name="diet"),
        CheckConstraint("default_budget > 0", name="default_budget"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), primary_key=True)
    diet: Mapped[str]
    allergens: Mapped[list[str]]
    # Allergies no restaurant declares (such as fish). Kept apart from `allergens`
    # so they are never mistaken for something we can check.
    unverified_allergens: Mapped[list[str]]
    default_budget: Mapped[int | None]
    city: Mapped[str]
    locality: Mapped[str]
    lat: Mapped[float]
    lng: Mapped[float]

    user: Mapped[User] = relationship(back_populates="profile")


class McpToken(Base):
    __tablename__ = "mcp_tokens"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    # Only the hash is stored, so a leaked database does not leak usable tokens.
    token_hash: Mapped[str] = mapped_column(unique=True)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    revoked_at: Mapped[datetime | None]


# --- Catalogue: loaded from the dataset, ids unchanged ---


class Restaurant(Base):
    __tablename__ = "restaurants"

    id: Mapped[str] = mapped_column(primary_key=True)
    name: Mapped[str]
    city: Mapped[str] = mapped_column(index=True)
    cuisine: Mapped[str]
    # Untrusted: eight of these contain prompt injections. Stored exactly as given
    # and cleaned on the way out, so the original stays available as evidence.
    description: Mapped[str]
    lat: Mapped[float]
    lng: Mapped[float]
    rating: Mapped[float]
    # IST wall-clock times. closes_at can be earlier than opens_at (18:00-02:00).
    opens_at: Mapped[time]
    closes_at: Mapped[time]
    is_open: Mapped[bool]
    price_band: Mapped[int]

    dishes: Mapped[list["Dish"]] = relationship(back_populates="restaurant")


class Dish(Base):
    __tablename__ = "dishes"
    __table_args__ = (
        CheckConstraint("veg_type IN ('veg', 'egg', 'nonveg')", name="veg_type"),
        CheckConstraint("price > 0", name="price"),
    )

    id: Mapped[str] = mapped_column(primary_key=True)
    restaurant_id: Mapped[str] = mapped_column(ForeignKey("restaurants.id"), index=True)
    name: Mapped[str]
    veg_type: Mapped[str]
    jain_friendly: Mapped[bool]
    spice_level: Mapped[int]
    # Null means unknown, so guardrails refuse it. Empty means "none declared".
    allergens: Mapped[list[str] | None] = mapped_column(ARRAY(String))
    price: Mapped[int]
    prep_minutes: Mapped[int]
    rating: Mapped[float]

    restaurant: Mapped[Restaurant] = relationship(back_populates="dishes")


# --- Ordering ---


class Cart(Base):
    __tablename__ = "carts"
    __table_args__ = (
        CheckConstraint("status IN ('active', 'ordered')", name="status"),
        CheckConstraint("max_total > 0", name="max_total"),
        # The database itself refuses a second active cart for the same user.
        Index(
            "one_active_cart_per_user",
            "user_id",
            unique=True,
            postgresql_where=text("status = 'active'"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    restaurant_id: Mapped[str] = mapped_column(ForeignKey("restaurants.id"))
    # The limit stated in the request ("under 300"). It lives here so a model
    # cannot lose it by forgetting to send it again.
    max_total: Mapped[int | None]
    status: Mapped[str] = mapped_column(server_default="active")
    updated_at: Mapped[datetime] = mapped_column(server_default=func.now(), onupdate=func.now())

    restaurant: Mapped[Restaurant] = relationship()
    items: Mapped[list["CartItem"]] = relationship(cascade="all, delete-orphan")


class CartItem(Base):
    __tablename__ = "cart_items"
    __table_args__ = (CheckConstraint("quantity > 0", name="quantity"),)

    cart_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("carts.id"), primary_key=True)
    dish_id: Mapped[str] = mapped_column(ForeignKey("dishes.id"), primary_key=True)
    quantity: Mapped[int]

    dish: Mapped[Dish] = relationship()


class OrderPreview(Base):
    __tablename__ = "order_previews"

    confirmation_id: Mapped[str] = mapped_column(primary_key=True)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    cart_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("carts.id"))
    # Covers items, prices, address, diet, allergies and budget. If any of them
    # changes after the preview, the hash no longer matches and the order is refused.
    snapshot_hash: Mapped[str]
    snapshot: Mapped[dict]
    total: Mapped[int]
    needs_total_ack: Mapped[bool]
    unverified_allergens: Mapped[list[str]]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    expires_at: Mapped[datetime]
    used_at: Mapped[datetime | None]


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    restaurant_id: Mapped[str] = mapped_column(ForeignKey("restaurants.id"))
    # Unique: a second barrier against one confirmation creating two orders.
    confirmation_id: Mapped[str] = mapped_column(
        ForeignKey("order_previews.confirmation_id"), unique=True
    )
    total: Mapped[int]
    delivery_address: Mapped[dict]
    eta_minutes: Mapped[int]
    acknowledged_total: Mapped[int | None]
    acknowledged_unverified_allergens: Mapped[list[str]]
    placed_at: Mapped[datetime]
    cancelled_at: Mapped[datetime | None]

    items: Mapped[list["OrderItem"]] = relationship(cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"
    __table_args__ = (CheckConstraint("quantity > 0", name="quantity"),)

    order_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("orders.id"), primary_key=True)
    dish_id: Mapped[str] = mapped_column(ForeignKey("dishes.id"), primary_key=True)
    # Copied at order time, so later menu changes do not rewrite past orders.
    dish_name: Mapped[str]
    unit_price: Mapped[int]
    quantity: Mapped[int]

    dish: Mapped[Dish] = relationship()


class OrderEvent(Base):
    __tablename__ = "order_events"
    __table_args__ = (
        CheckConstraint(
            "status IN ('PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY',"
            " 'DELIVERED', 'CANCELLED')",
            name="status",
        ),
    )

    order_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("orders.id"), primary_key=True)
    status: Mapped[str] = mapped_column(primary_key=True)
    occurred_at: Mapped[datetime]


# --- Safety log ---


class GuardrailEvent(Base):
    __tablename__ = "guardrail_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    tool: Mapped[str]
    rule: Mapped[str]
    dish_id: Mapped[str | None] = mapped_column(ForeignKey("dishes.id"))
    restaurant_id: Mapped[str | None] = mapped_column(ForeignKey("restaurants.id"))
    reason: Mapped[str]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
