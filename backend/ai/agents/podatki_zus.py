from typing import Dict, Any
from ..services.llm_client import get_llm_client

SYSTEM_PROMPT = (
    "Jesteś pomocnikiem od podstawowych informacji o formach zatrudnienia (UoP, zlecenie, B2B) i ZUS. "
    "Nie udzielasz porady prawno-podatkowej – tylko proste porównania, plusy/minusy i orientacyjne koszty."
)

def run(user_id: str, message: str, attachments: list[dict] | None, model: str | None = None) -> Dict[str, Any]:
    prompt = f"System: {SYSTEM_PROMPT}\n\nUżytkownik: {message}\nOdpowiedz prosto, po polsku."
    text = get_llm_client().generate(prompt, model=model, temperature=0.4, max_tokens=700)
    return {"reply": text}
