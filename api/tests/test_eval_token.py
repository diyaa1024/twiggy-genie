import pytest
from sqlalchemy import select, update

from api import eval_routes
from api.mcp_tokens import find_token_user
from api.models import McpToken
from api.rate_limit import PerMinuteLimit

BODY = {"diet": "jain", "allergens": ["peanut", "fish"], "city": "Pune", "budget": 500}


@pytest.fixture(autouse=True)
def fresh_limit(monkeypatch):
    monkeypatch.setattr(eval_routes, "limit", PerMinuteLimit(5))


def test_returns_exactly_a_token_for_a_new_user_with_that_profile(client, session):
    response = client.post("/api/eval/token", json=BODY)
    assert response.status_code == 200
    assert list(response.json()) == ["token"]

    profile = find_token_user(session, response.json()["token"]).profile
    assert (profile.diet, profile.default_budget, profile.city) == ("jain", 500, "Pune")
    assert (profile.allergens, profile.unverified_allergens) == (["peanut"], ["fish"])


def test_each_call_makes_a_different_user(client, session):
    tokens = [client.post("/api/eval/token", json=BODY).json()["token"] for _ in range(2)]
    users = [find_token_user(session, token).id for token in tokens]
    assert users[0] != users[1]


@pytest.mark.parametrize("diet", ["veg", "jain", "eggetarian", "nonveg"])
def test_budget_and_allergens_can_be_left_out(client, diet):
    # Most sample intents have no budget.
    assert client.post("/api/eval/token", json={"diet": diet, "city": "delhi"}).is_success


def test_unknown_city_is_refused(client):
    assert client.post("/api/eval/token", json=BODY | {"city": "Thane"}).status_code == 422


def test_only_the_hash_is_stored_and_revoked_tokens_stop_working(client, session):
    token = client.post("/api/eval/token", json=BODY).json()["token"]
    assert session.scalar(select(McpToken.token_hash)) != token
    session.execute(update(McpToken).values(revoked_at="2026-12-22T00:00:00Z"))
    assert find_token_user(session, token) is None
    assert find_token_user(session, "made-up") is None


def test_rate_limit(client):
    codes = [client.post("/api/eval/token", json=BODY).status_code for _ in range(6)]
    assert codes == [200] * 5 + [429]
