from __future__ import annotations

import os
import re
from datetime import datetime, date
from enum import Enum
from typing import List, Optional

from fastapi import APIRouter
from pydantic import BaseModel, Field
from motor.motor_asyncio import AsyncIOMotorClient
from openai import OpenAI


# ----- Mongo -----

MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "elektron")


_client: AsyncIOMotorClient | None = None


def get_db():
    global _client
    if _client is None:
        _client = AsyncIOMotorClient(MONGO_URL)
    return _client[MONGO_DB_NAME]


# ----- OpenAI -----

_openai_client: OpenAI | None = None


def get_openai_client() -> OpenAI:
    global _openai_client
    if _openai_client is None:
        _openai_client = OpenAI()
    return _openai_client


# ----- Schemy request/response -----

class Attachment(BaseModel):
    filename: str
    content_type: str
    url: str


class ChatRequest(BaseModel):
    user_id: str
    message: str
    attachments: List[Attachment] = Field(default_factory=list)


class JobAdType(str, Enum):
    EMPLOYEE = "employee"
    SUBCONTRACTOR = "subcontractor"


class JobAd(BaseModel):
    type: JobAdType
    role: str
    location: Optional[str] = None
    employment_type: Optional[str] = None
    title: str
    body: str
    posting_tips: List[str] = Field(default_factory=list)


class AssetLogKind(str, Enum):
    REPAIR = "repair"
    COST = "cost"
    INCOME = "income"


class AssetLogInput(BaseModel):
    date: date
    asset_name: str
    kind: AssetLogKind
    description: str
    amount: float


class WorkLogEntry(BaseModel):
    date: date
    client_name: Optional[str] = None
    description: str
    hours: float
    location: Optional[str] = None


class WorkLogInput(BaseModel):
    entries: List[WorkLogEntry]


class ChatResponse(BaseModel):
    reply: str
    job_ad: Optional[JobAd] = None
    asset_log_input: Optional[AssetLogInput] = None
    worklog_input: Optional[WorkLogInput] = None


router = APIRouter(prefix="/api", tags=["chat"])


# ----- Decyzja trybu -----

def decide_mode(message: str) -> str:
    text = message.lower()

    # ogłoszenia
    if any(x in text for x in ["ogłoszenie", "ogloszenie", "pracownika", "pracownik", "podwykonawc", "rekrutacja", "szukam ekipy"]):
        return "job_ad"

    # sprzęt / flota
    if any(
        x in text
        for x in [
            "minikoparka",
            "podnośnik",
            "podnosnik",
            "bus",
            "paliwo",
            "naprawa",
            "serwis",
            "zarobił",
            "zarobila",
            "zarobek",
        ]
    ):
        return "asset_log"

    # dzisiejsze prace / worklog
    if any(
        x in text
        for x in [
            "dzisiejsze prace",
            "zapisz dzisiejsze prace",
            "podsumuj dzisiejsze prace",
            "podsumuj dzień",
            "podsumowanie dnia",
            "zapisz dzien",
        ]
    ):
        return "worklog"

    return "generic"


# ----- Prompty -----

JOB_AD_SYSTEM_PROMPT = """
Jesteś asystentem elektryka w Polsce. Masz przygotować ogłoszenie o pracownika lub podwykonawcę.

ZWRÓĆ WYŁĄCZNIE JSON w formacie:

{
  "type": "employee" | "subcontractor",
  "role": "...",
  "location": "...",
  "employment_type": "...",
  "title": "...",
  "body": "...",
  "posting_tips": ["...", "..."]
}
"""

ASSET_LOG_SYSTEM_PROMPT = """
Jesteś asystentem elektryka od logów sprzętu (minikoparka, podnośnik, busy).

ZWRÓĆ WYŁĄCZNIE JSON w formacie:

{
  "date": "RRRR-MM-DD",
  "asset_name": "...",
  "kind": "repair" | "cost" | "income",
  "description": "...",
  "amount": liczba
}
"""

WORKLOG_SYSTEM_PROMPT = """
Jesteś asystentem elektryka do zapisywania dzisiejszych prac.

Na podstawie wypowiedzi użytkownika masz zwrócić WYŁĄCZNIE JSON w formacie:

{
  "entries": [
    {
      "date": "RRRR-MM-DD",
      "client_name": "...",
      "description": "...",
      "hours": liczba,
      "location": "..."
    },
    ...
  ]
}

Zasady:
- Jeśli użytkownik mówi "dzisiaj", przyjmij dzisiejszą datę.
- Możesz mieć kilka wpisów (entries) w jednym żądaniu.
- description: krótko co było robione.
- hours: liczba godzin (np. 3.5). Jeśli poda "około 3 godzin" -> 3.
- Jeśli nie poda lokalizacji lub klienta, zostaw puste (null).
"""


# ----- Funkcje pomocnicze: LLM -----

async def generate_job_ad(message: str) -> JobAd:
    client = get_openai_client()
    resp = client.responses.create(
        model="gpt-4o-mini",
        input=[
            {"role": "system", "content": JOB_AD_SYSTEM_PROMPT},
            {"role": "user", "content": message},
        ],
        max_output_tokens=900,
    )
    text = resp.output[0].content[0].text.strip()
    try:
        return JobAd.model_validate_json(text)
    except Exception:
        return JobAd(
            type=JobAdType.EMPLOYEE,
            role="Elektryk",
            location=None,
            employment_type=None,
            title="Ogłoszenie",
            body=text,
            posting_tips=[],
        )


async def generate_asset_log(message: str) -> AssetLogInput:
    client = get_openai_client()
    resp = client.responses.create(
        model="gpt-4o-mini",
        input=[
            {"role": "system", "content": ASSET_LOG_SYSTEM_PROMPT},
            {"role": "user", "content": message},
        ],
        max_output_tokens=400,
    )
    text = resp.output[0].content[0].text.strip()
    try:
        return AssetLogInput.model_validate_json(text)
    except Exception:
        return AssetLogInput(
            date=date.today(),
            asset_name="Sprzęt",
            kind=AssetLogKind.COST,
            description=message,
            amount=0.0,
        )


async def generate_worklog(message: str) -> WorkLogInput:
    client = get_openai_client()
    resp = client.responses.create(
        model="gpt-4o-mini",
        input=[
            {"role": "system", "content": WORKLOG_SYSTEM_PROMPT},
            {"role": "user", "content": message},
        ],
        max_output_tokens=900,
    )
    text = resp.output[0].content[0].text.strip()
    try:
        return WorkLogInput.model_validate_json(text)
    except Exception:
        return WorkLogInput(
            entries=[
                WorkLogEntry(
                    date=date.today(),
                    client_name=None,
                    description=message,
                    hours=0.0,
                    location=None,
                )
            ]
        )


async def generate_generic_reply(message: str) -> str:
    client = get_openai_client()
    resp = client.responses.create(
        model="gpt-4o-mini",
        input=[
            {
                "role": "system",
                "content": (
                    "Jesteś asystentem elektryka. Odpowiadasz krótko po polsku, konkretnie. "
                    "Możesz pomagać z kosztorysami, prostym planowaniem, ale nie udzielasz "
                    "indywidualnych porad podatkowych ani prawnych."
                ),
            },
            {"role": "user", "content": message},
        ],
        max_output_tokens=900,
    )
    return resp.output[0].content[0].text.strip()


# ----- Zapis do Mongo -----

async def save_asset_log(user_id: str, log: AssetLogInput) -> str:
    db = get_db()
    assets = db["assets"]
    asset_logs = db["asset_logs"]

    pattern = re.compile(f"^{re.escape(log.asset_name)}$", re.IGNORECASE)
    asset = await assets.find_one({"user_id": user_id, "name": pattern})

    if not asset:
        return (
            f"Nie znalazłem sprzętu o nazwie '{log.asset_name}'. "
            "Dodaj go w zakładce Sprzęt (ta sama nazwa), wtedy log będzie zapisywany automatycznie."
        )

    await asset_logs.insert_one(
        {
            "user_id": user_id,
            "asset_id": asset["_id"],
            "date": log.date.isoformat(),
            "kind": log.kind.value,
            "description": log.description,
            "amount": float(log.amount),
            "created_at": datetime.utcnow().isoformat(),
        }
    )
    return f"Log sprzętu '{asset['name']}' zapisany ({log.kind.value} {log.amount:.2f} PLN)."


async def save_worklog(user_id: str, worklog: WorkLogInput) -> int:
    db = get_db()
    work_logs = db["work_logs"]
    docs = []
    now_iso = datetime.utcnow().isoformat()
    for entry in worklog.entries:
        docs.append(
            {
                "user_id": user_id,
                "date": entry.date.isoformat(),
                "client_name": entry.client_name,
                "description": entry.description,
                "hours": float(entry.hours),
                "location": entry.location,
                "created_at": now_iso,
            }
        )
    if not docs:
        return 0
    res = await work_logs.insert_many(docs)
    return len(res.inserted_ids)


# ----- Endpoint główny -----

@router.post("/chat", response_model=ChatResponse)
async def chat_endpoint(request: ChatRequest) -> ChatResponse:
    mode = decide_mode(request.message)

    if mode == "job_ad":
        job_ad = await generate_job_ad(request.message)
        reply_lines = [
            f"Tytuł: {job_ad.title}",
            "",
            job_ad.body,
        ]
        if job_ad.posting_tips:
            reply_lines.append("")
            reply_lines.append("Gdzie warto dodać ogłoszenie:")
            for tip in job_ad.posting_tips:
                reply_lines.append(f"- {tip}")
        return ChatResponse(reply="\n".join(reply_lines), job_ad=job_ad)

    if mode == "asset_log":
        asset_log = await generate_asset_log(request.message)
        base_reply = (
            f"Zapis logu sprzętu (log AI): {asset_log.asset_name}, "
            f"{asset_log.kind.value} {asset_log.amount:.2f} PLN – {asset_log.description}."
        )
        info = await save_asset_log(request.user_id, asset_log)
        reply = f"{base_reply}\n\n[{info}]"
        return ChatResponse(reply=reply, asset_log_input=asset_log)

    if mode == "worklog":
        worklog = await generate_worklog(request.message)
        saved_count = await save_worklog(request.user_id, worklog)
        reply = f"Zapisałem dzisiejsze prace: {saved_count} wpis(ów) w dzienniku prac."
        return ChatResponse(reply=reply, worklog_input=worklog)

    reply = await generate_generic_reply(request.message)
    return ChatResponse(reply=reply)
