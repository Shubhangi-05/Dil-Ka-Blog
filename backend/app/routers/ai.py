"""Opt-in text assistance. Send only the excerpt explicitly requested by the writer."""
from collections import deque
from threading import Lock
from time import monotonic
from typing import Literal

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.core.config import settings
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.schemas.blog import Design

router = APIRouter(prefix="/api/v1/ai", tags=["Writing assistant"])
requests = {}
lock = Lock()


class Prompt(BaseModel):
    action: Literal["Improve", "Shorten", "Continue", "Suggest titles", "Excerpt",
                    "Poetry feedback", "Hindi", "English", "Devanagari", "Design"]
    text: str = Field(min_length=1, max_length=6000)


@router.get("/status")
def status(user: User = Depends(get_current_user)):
    return {"enabled": bool(settings.AI_URL and settings.AI_MODEL)}


@router.post("/suggest")
async def suggest(prompt: Prompt, user: User = Depends(get_current_user)):
    if not settings.AI_URL or not settings.AI_MODEL:
        raise HTTPException(503, "Writing assistance is not configured")
    with lock:
        times = requests.setdefault(user.id, deque())
        now = monotonic()
        while times and now - times[0] > 60:
            times.popleft()
        if len(times) >= 10:
            raise HTTPException(429, "Please wait a minute before asking again")
        times.append(now)
    instruction = (
        "You are a bilingual writing editor. Work only with the supplied text. "
        "Preserve voice, facts, language and line breaks unless asked to translate. "
        "Hindi and English mean natural translation. Devanagari means transliteration. "
        "For Continue give only the continuation. For Suggest titles give three suggestions. "
        "Return plain text only, no HTML or preamble. Task: " + prompt.action
    )
    if prompt.action == "Design":
        instruction = ("Choose a blog design from the brief. Return only a JSON object "
                       "matching this schema: " + str(Design.model_json_schema()))
    headers = {}
    if settings.AI_KEY:
        headers["Authorization"] = "Bearer " + settings.AI_KEY
    try:
        async with httpx.AsyncClient(timeout=45) as client:
            response = await client.post(settings.AI_URL, headers=headers, json={
                "model": settings.AI_MODEL, "max_tokens": 2048,
                "messages": [{"role": "system", "content": instruction},
                             {"role": "user", "content": prompt.text}]
            })
            response.raise_for_status()
            choice = response.json()["choices"][0]
            if choice.get("finish_reason") == "length":
                raise ValueError("Truncated response")
            text = choice["message"]["content"]
            if not isinstance(text, str) or not text.strip():
                raise ValueError("Empty response")
            if prompt.action == "Design":
                return Design.model_validate_json(text)
            return {"text": text.strip()}
    except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError):
        raise HTTPException(502, "Could not get a complete suggestion. Try a shorter selection.")
