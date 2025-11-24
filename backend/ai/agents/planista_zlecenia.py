from typing import Dict, Any
from ..services.llm_client import get_llm_client

SYSTEM_PROMPT = (
    "Jesteś planistą prac elektrycznych. Dzielisz pracę na etapy i szacujesz czasy, proponujesz prosty harmonogram."
)

def run(user_id: str, message: str, attachments: list[dict] | None, model: str | None = None) -> Dict[str, Any]:
    prompt = (
        f"System: {SYSTEM_PROMPT}\n\n"
        f"Zadanie: {message}\n"
        "Wynik: etapy z orientacyjnym czasem i prosty harmonogram (po polsku)."
    )
    text = get_llm_client().generate(prompt, model=model, temperature=0.3, max_tokens=800)
    return {"reply": text}
