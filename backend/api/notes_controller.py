from __future__ import annotations

from datetime import datetime
from typing import List

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
from motor.motor_asyncio import AsyncIOMotorClient
import os
from bson import ObjectId


MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "elektron")


_client_notes: AsyncIOMotorClient | None = None


def get_db_notes():
    global _client_notes
    if _client_notes is None:
        _client_notes = AsyncIOMotorClient(MONGO_URL)
    return _client_notes[MONGO_DB_NAME]


class NoteCreate(BaseModel):
    text: str = Field(..., min_length=1)


class NoteOut(BaseModel):
    id: str
    text: str
    created_at: datetime


router = APIRouter(prefix="/api/notes", tags=["notes"])


@router.get("", response_model=List[NoteOut])
async def list_notes(user_id: str = Query(...)):
    db = get_db_notes()
    cursor = db["scratch_notes"].find({"user_id": user_id}).sort("created_at", -1)
    docs = await cursor.to_list(length=100)
    out: List[NoteOut] = []
    for d in docs:
        created = d.get("created_at")
        if isinstance(created, str):
            created_dt = datetime.fromisoformat(created)
        else:
            created_dt = created or datetime.utcnow()
        out.append(
            NoteOut(
                id=str(d["_id"]),
                text=d["text"],
                created_at=created_dt,
            )
        )
    return out


@router.post("", response_model=NoteOut)
async def create_note(payload: NoteCreate, user_id: str = Query(...)):
    db = get_db_notes()
    now = datetime.utcnow()
    doc = {
        "user_id": user_id,
        "text": payload.text,
        "created_at": now.isoformat(),
    }
    res = await db["scratch_notes"].insert_one(doc)
    doc["_id"] = res.inserted_id
    return NoteOut(id=str(doc["_id"]), text=doc["text"], created_at=now)


@router.delete("/{note_id}")
async def delete_note(note_id: str, user_id: str = Query(...)):
    db = get_db_notes()
    res = await db["scratch_notes"].delete_one({"_id": ObjectId(note_id), "user_id": user_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Notatka nie istnieje.")
    return {"ok": True}
