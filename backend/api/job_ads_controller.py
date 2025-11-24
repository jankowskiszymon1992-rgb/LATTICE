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


_client_ja: AsyncIOMotorClient | None = None


def get_db_job_ads():
    global _client_ja
    if _client_ja is None:
        _client_ja = AsyncIOMotorClient(MONGO_URL)
    return _client_ja[MONGO_DB_NAME]


class JobAdCreate(BaseModel):
    type: str = Field(..., regex="^(employee|subcontractor)$")
    role: str
    location: str | None = None
    employment_type: str | None = None
    title: str
    body: str


class JobAdOut(BaseModel):
    id: str
    type: str
    role: str
    location: str | None
    employment_type: str | None
    title: str
    body: str
    created_at: datetime


router = APIRouter(prefix="/api/job-ads", tags=["job-ads"])


@router.get("", response_model=List[JobAdOut])
async def list_job_ads(user_id: str = Query(...)):
    db = get_db_job_ads()
    cursor = db["job_ads"].find({"user_id": user_id}).sort("created_at", -1)
    docs = await cursor.to_list(length=100)
    return [
        JobAdOut(
            id=str(d["_id"]),
            type=d["type"],
            role=d["role"],
            location=d.get("location"),
            employment_type=d.get("employment_type"),
            title=d["title"],
            body=d["body"],
            created_at=datetime.fromisoformat(d["created_at"]),
        )
        for d in docs
    ]


@router.post("", response_model=JobAdOut)
async def create_job_ad(payload: JobAdCreate, user_id: str = Query(...)):
    db = get_db_job_ads()
    doc = {
        "user_id": user_id,
        "type": payload.type,
        "role": payload.role,
        "location": payload.location,
        "employment_type": payload.employment_type,
        "title": payload.title,
        "body": payload.body,
        "created_at": datetime.utcnow().isoformat(),
    }
    res = await db["job_ads"].insert_one(doc)
    doc["_id"] = res.inserted_id
    return JobAdOut(
        id=str(doc["_id"]),
        type=doc["type"],
        role=doc["role"],
        location=doc.get("location"),
        employment_type=doc.get("employment_type"),
        title=doc["title"],
        body=doc["body"],
        created_at=datetime.fromisoformat(doc["created_at"]),
    )


@router.delete("/{job_ad_id}")
async def delete_job_ad(job_ad_id: str, user_id: str = Query(...)):
    db = get_db_job_ads()
    res = await db["job_ads"].delete_one({"_id": ObjectId(job_ad_id), "user_id": user_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Ogłoszenie nie istnieje.")
    return {"ok": True}
