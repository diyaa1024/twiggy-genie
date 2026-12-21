"""POST /api/eval/token: a fresh user and MCP token for the graders' tests."""

import uuid

from fastapi import APIRouter, HTTPException, Request, status

from api.allergens import split_allergens
from api.auth_routes import DbSession
from api.config import EVAL_TOKENS_PER_MINUTE
from api.locations import city_centre, find_city
from api.mcp_tokens import issue_token
from api.models import Profile, User
from api.rate_limit import PerMinuteLimit
from api.schemas import EvalTokenInput, EvalTokenOutput

router = APIRouter(prefix="/api/eval")
limit = PerMinuteLimit(EVAL_TOKENS_PER_MINUTE)


@router.post("/token")
def create_eval_token(body: EvalTokenInput, request: Request, session: DbSession) -> EvalTokenOutput:
    if not limit.allow(request.client.host if request.client else "unknown"):
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Too many tokens. Wait a minute.")
    city = find_city(body.city)
    if city is None:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Twiggy is not in that city.")

    locality, (lat, lng) = city_centre(city)
    allergens, unverified = split_allergens(body.allergens)
    # .invalid is reserved and can never receive mail. With no password hash,
    # nobody can log in as this user either.
    user = User(
        email=f"eval-{uuid.uuid4()}@eval.invalid",
        profile=Profile(
            diet=body.diet,
            allergens=allergens,
            unverified_allergens=unverified,
            default_budget=body.budget,
            city=city,
            locality=locality,
            lat=lat,
            lng=lng,
        ),
    )
    session.add(user)
    session.flush()  # gives the user an id, which the token needs
    token = issue_token(session, user)
    session.commit()
    return EvalTokenOutput(token=token)
