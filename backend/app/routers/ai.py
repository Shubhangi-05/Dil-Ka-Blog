"""Authenticated editing and constrained layout generation."""
import json
from collections import deque
from threading import Lock
from time import monotonic
from typing import Literal

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.core.config import settings
from app.local_ai import MODEL, installed, local
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.schemas.blog import Design

router = APIRouter(prefix="/api/v1/ai", tags=["Writing assistant"])
requests = {}
lock = Lock()


class Prompt(BaseModel):
    action: Literal["Improve", "Shorten", "Continue", "Suggest titles", "Excerpt",
                    "Poetry feedback", "Hindi", "English", "Devanagari", "Design",
                    "Grammar", "Expand", "Outline", "Feedback", "Rewrite"]
    text: str = Field(min_length=1, max_length=6000)
    tone: Literal["Original", "Conversational", "Professional", "Poetic", "Simple"] = "Original"
    guidance: str = Field(default="", max_length=400)
    current: Design | None = None


TASKS = {
    "Improve": "Polish this passage for flow and clarity without changing its meaning.",
    "Rewrite": "Rewrite the passage according to the writer's directions.",
    "Shorten": "Cut repetition and return a shorter version, about half the words.",
    "Continue": "Write the next two sentences. Return only the continuation.",
    "Grammar": "Correct spelling and grammar. Make the smallest possible edits.",
    "Expand": "Expand this passage with concrete detail. Do not invent facts.",
    "Outline": "Create a short outline with five distinct points for this topic.",
    "Suggest titles": "Give exactly three short title ideas, one per line, no bullets or numbers.",
    "Excerpt": "Summarize the passage in one sentence, under 35 words.",
    "Poetry feedback": "As a poetry editor, give two specific suggestions on rhythm and imagery.",
    "Feedback": "Give two short actionable editorial suggestions, citing phrases from the passage.",
    "Hindi": "Translate into natural Hindi using Devanagari script. Return Hindi only.",
    "English": "Translate into natural English. Return English only.",
    "Devanagari": "Transliterate Romanized Hindi into Devanagari. Keep the exact words.",
}


def model_request(prompt: Prompt):
    design = prompt.action == "Design"
    options = {}
    if design:
        fields = Design.model_json_schema()["properties"]
        properties = {key: {"type": "string", "enum": value["enum"]}
                      for key, value in fields.items() if "enum" in value}
        properties["lead"] = {"type": "string", "enum": ["intro", "featured", "topics", "about", "posts"]}
        schema = {"type": "object", "properties": properties, "required": list(properties),
                  "additionalProperties": False}
        system = ("You design blog themes. Choose one value for each key. lead means first section. "
                  "Use midnight for dark, rose for pink, forest for green, paper for white. "
                  "Keep existing values unless a change is requested. Output only JSON. Choices: "
                  + json.dumps({k: v["enum"] for k, v in properties.items()}))
        if prompt.current:
            current = prompt.current.model_dump(exclude={"sections", "accent"})
            current["lead"] = (prompt.current.sections or ["intro"])[0]
            system += " Existing design: " + json.dumps(current)
        if settings.AI_LOCAL:
            options["response_format"] = {"type": "json_object", "schema": schema}
    else:
        system = (TASKS[prompt.action] + " Return only the requested text, without a preamble or HTML. "
                  "Keep the source language, voice and line breaks unless translation is requested.")
        if prompt.tone != "Original":
            system += " Tone: " + prompt.tone
        if prompt.guidance:
            system += " Writer's directions: " + prompt.guidance
    return {
        "model": MODEL if settings.AI_LOCAL else settings.AI_MODEL,
        "max_tokens": 240 if design else min(900, max(160, len(prompt.text) * 2)),
        "temperature": 0.2 if design or prompt.action in ("Grammar", "Hindi", "English") else 0.65,
        "messages": [{"role": "system", "content": system},
                     {"role": "user", "content": prompt.text}], **options,
    }


def parse_design(text: str, current: Design | None):
    data = json.loads(text.removeprefix("```json").removesuffix("```").strip())
    if not isinstance(data, dict):
        raise ValueError("Expected design object")
    lead = data.pop("lead", None)
    sections = list(current.sections) if current and current.sections else [
        "intro", "featured", "posts", "topics", "about"]
    if lead:
        sections = [lead] + [s for s in sections if s != lead]
    data["sections"] = sections
    if current and current.palette == data.get("palette"):
        data["accent"] = current.accent
    return Design.model_validate(data)


@router.get("/status")
def status(user: User = Depends(get_current_user)):
    if settings.AI_LOCAL:
        return {"enabled": installed(), "local": True, "model": MODEL}
    return {"enabled": bool(settings.AI_URL and settings.AI_MODEL),
            "local": settings.AI_LOCAL, "model": settings.AI_MODEL}


@router.post("/suggest")
async def suggest(prompt: Prompt, user: User = Depends(get_current_user)):
    if not status(user)["enabled"]:
        raise HTTPException(503, "Writing assistance is unavailable. Check the model server.")
    if not prompt.text.strip():
        raise HTTPException(422, "Enter some text first.")
    with lock:
        times = requests.setdefault(user.id, deque())
        now = monotonic()
        while times and now - times[0] > 60:
            times.popleft()
        if len(times) >= 10:
            raise HTTPException(429, "Please wait a minute before asking again")
        times.append(now)
    headers = {}
    if settings.AI_KEY:
        headers["Authorization"] = "Bearer " + settings.AI_KEY
    try:
        async with httpx.AsyncClient(timeout=240, trust_env=not settings.AI_LOCAL) as client:
            body = model_request(prompt)
            if settings.AI_LOCAL:
                response = await local.complete(client, body)
            else:
                response = await client.post(settings.AI_URL, headers=headers, json=body)
            response.raise_for_status()
            choice = response.json()["choices"][0]
            if choice.get("finish_reason") == "length":
                raise ValueError("Truncated response")
            text = choice["message"]["content"]
            if not isinstance(text, str) or not text.strip():
                raise ValueError("Empty response")
            if prompt.action == "Design":
                return parse_design(text.strip(), prompt.current)
            return {"text": text.strip()}
    except httpx.TimeoutException:
        raise HTTPException(504, "The model timed out. Try a shorter passage.")
    except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError):
        raise HTTPException(502, "Could not get a complete suggestion. Try a shorter selection.")
