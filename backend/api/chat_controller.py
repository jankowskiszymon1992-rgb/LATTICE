from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from ..ai.core.orchestrator import orch_singleton

router = APIRouter(prefix="/api", tags=["chat"])

class Attachment(BaseModel):
    filename: str
    content_type: str
    url: Optional[str] = None
    base64: Optional[str] = None

class ChatRequest(BaseModel):
    user_id: str = Field(..., min_length=1)
    message: str = Field(..., min_length=1, max_length=5000)
    attachments: Optional[List[Attachment]] = None

class ChatResponse(BaseModel):
    reply: str
    structured_cost: Optional[Dict[str, Any]] = None

@router.post("/chat", response_model=ChatResponse)
async def chat_endpoint(payload: ChatRequest):
    try:
        res = orch_singleton.handle(payload.user_id, payload.message, [a.dict() for a in (payload.attachments or [])])
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI error: {str(e)}")
