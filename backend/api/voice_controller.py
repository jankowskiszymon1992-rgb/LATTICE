from __future__ import annotations

import os
from typing import Annotated

from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel
from openai import OpenAI

router = APIRouter(prefix="/api/voice", tags=["voice"])

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
client = OpenAI()


class TranscribeResponse(BaseModel):
    text: str


@router.post("/transcribe", response_model=TranscribeResponse)
async def transcribe_audio(
    file: Annotated[UploadFile, File(..., description="Audio file from browser (webm/ogg/mp3)")],
) -> TranscribeResponse:
    """
    Fallback rozpoznawania mowy:
    - front wysyła audio (webm/ogg/mp3),
    - backend używa OpenAI Whisper, zwraca tekst.
    """
    if not OPENAI_API_KEY:
        raise HTTPException(status_code=500, detail="OPENAI_API_KEY nie jest ustawiony.")

    # wczytujemy cały plik do pamięci
    data = await file.read()

    # nagłówek filename + format – OpenAI używa rozszerzenia tylko opisowo
    tmp_name = file.filename or "audio.webm"

    try:
        # whisper-1 – klasyczny model do transkrypcji mowy
        transcription = client.audio.transcriptions.create(
            model="whisper-1",
            file=(tmp_name, data, file.content_type or "audio/webm"),
            language="pl",
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Błąd transkrypcji: {exc}") from exc

    text = getattr(transcription, "text", "").strip()
    if not text:
        raise HTTPException(status_code=500, detail="Nie udało się odczytać tekstu z nagrania.")

    return TranscribeResponse(text=text)
