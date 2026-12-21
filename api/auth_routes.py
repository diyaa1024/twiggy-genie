"""Sign up, log in, and the user's own profile."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from api.allergens import split_allergens
from api.database import get_session
from api.locations import LOCALITIES, find_coordinates
from api.models import Profile, User
from api.schemas import LoginInput, LoginOutput, ProfileInput, ProfileOutput, SignUpInput
from api.security import create_login_token, hash_password, password_matches, read_login_token

router = APIRouter(prefix="/api")
DbSession = Annotated[Session, Depends(get_session)]

_bearer = HTTPBearer(auto_error=False)


def current_user(
    session: DbSession,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
) -> User:
    """The logged-in user. Every private route depends on this."""
    user_id = read_login_token(credentials.credentials) if credentials else None
    user = session.get(User, user_id) if user_id else None
    if user is None:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Please log in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


CurrentUser = Annotated[User, Depends(current_user)]


@router.get("/localities")
def list_localities() -> dict[str, list[str]]:
    return {city: list(areas) for city, areas in LOCALITIES.items()}


@router.post("/auth/signup", status_code=status.HTTP_201_CREATED)
def sign_up(body: SignUpInput, session: DbSession) -> LoginOutput:
    user = User(email=body.email, password_hash=hash_password(body.password), profile=Profile())
    apply_profile(user.profile, body.profile)
    session.add(user)
    try:
        session.commit()
    except IntegrityError:
        # The unique email rule decides, not a lookup first: two sign-ups arriving
        # together would both pass a lookup.
        raise HTTPException(status.HTTP_409_CONFLICT, "That email already has an account.")
    return LoginOutput(access_token=create_login_token(user.id))


@router.post("/auth/login")
def log_in(body: LoginInput, session: DbSession) -> LoginOutput:
    user = session.scalar(select(User).where(User.email == body.email))
    if (
        user is None
        or user.password_hash is None
        or not password_matches(body.password, user.password_hash)
    ):
        # The same message either way, so it does not say which emails exist.
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong email or password.")
    return LoginOutput(access_token=create_login_token(user.id))


@router.get("/profile")
def read_profile(user: CurrentUser) -> ProfileOutput:
    return profile_output(user)


@router.put("/profile")
def update_profile(body: ProfileInput, user: CurrentUser, session: DbSession) -> ProfileOutput:
    apply_profile(user.profile, body)
    session.commit()
    return profile_output(user)


def apply_profile(profile: Profile, body: ProfileInput) -> None:
    coordinates = find_coordinates(body.city, body.locality)
    if coordinates is None:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "We don't deliver there. Pick a city and locality from /api/localities.",
        )
    profile.diet = body.diet
    profile.allergens, profile.unverified_allergens = split_allergens(body.allergens)
    profile.default_budget = body.default_budget
    profile.city = body.city
    profile.locality = body.locality
    profile.lat, profile.lng = coordinates


def profile_output(user: User) -> ProfileOutput:
    profile = user.profile
    return ProfileOutput(
        email=user.email,
        diet=profile.diet,
        allergens=profile.allergens,
        unverified_allergens=profile.unverified_allergens,
        default_budget=profile.default_budget,
        city=profile.city,
        locality=profile.locality,
    )
