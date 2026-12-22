"""POST /api/chat: one message in, a live stream of what Genie does out."""

import json
import uuid
from collections.abc import AsyncIterator
from functools import lru_cache
from typing import Annotated

import anyio.to_thread
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import delete
from sqlalchemy.orm import Session

from api.agent.brain import Brain, brain_from_settings
from api.agent.chat import run_turn
from api.auth_routes import CurrentUser
from api.config import CHAT_MESSAGES_PER_MINUTE
from api.database import get_engine
from api.mcp_tokens import hash_token, issue_token
from api.models import McpToken, User
from api.rate_limit import PerMinuteLimit

router = APIRouter(prefix="/api")
limit = PerMinuteLimit(CHAT_MESSAGES_PER_MINUTE)


class ChatInput(BaseModel):
    conversation_id: uuid.UUID
    message: str = Field(min_length=1, max_length=1000)


@lru_cache
def get_brain() -> Brain | None:
    return brain_from_settings()


@router.post("/chat")
async def chat(
    body: ChatInput, user: CurrentUser, brain: Annotated[Brain | None, Depends(get_brain)]
) -> StreamingResponse:
    if brain is None:
        raise HTTPException(503, "Chat is off: set GEMINI_API_KEY in .env.")
    if not limit.allow(str(user.id)):
        raise HTTPException(429, "Too many messages. Please wait a minute.")
    # The user id is part of the key, so nobody can open another person's chat by its id.
    thread_id = f"{user.id}:{body.conversation_id}"
    return StreamingResponse(
        _stream(brain, user.id, thread_id, body.message),
        media_type="text/event-stream",
        # Stops servers in between from holding the events back until the reply is complete.
        # "no-transform" matters most: without it, Next.js compresses the stream in one piece.
        headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"},
    )


async def _stream(
    brain: Brain, user_id: uuid.UUID, thread_id: str, message: str
) -> AsyncIterator[str]:
    # Genie signs in to /mcp like any other client. Its token lasts for this one reply.
    token = await anyio.to_thread.run_sync(_new_token, user_id)
    try:
        async for event in run_turn(brain, token, thread_id, message):
            yield f"event: {event['type']}\ndata: {json.dumps(event, ensure_ascii=False)}\n\n"
    finally:
        # Shielded, so the token is deleted even if the user closes the page mid-reply.
        with anyio.CancelScope(shield=True):
            await anyio.to_thread.run_sync(_delete_token, token)


def _new_token(user_id: uuid.UUID) -> str:
    with Session(get_engine()) as session:
        token = issue_token(session, session.get(User, user_id))
        session.commit()
        return token


def _delete_token(token: str) -> None:
    with Session(get_engine()) as session:
        session.execute(delete(McpToken).where(McpToken.token_hash == hash_token(token)))
        session.commit()
