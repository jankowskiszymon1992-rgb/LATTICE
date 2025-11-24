from fastapi import APIRouter
import os

router = APIRouter()

@router.get("/test-key")
async def test_key():
    return {
            "status": "OK",
                    "keyExists": bool(os.environ.get("OPENAI_API_KEY"))
                        }
                    