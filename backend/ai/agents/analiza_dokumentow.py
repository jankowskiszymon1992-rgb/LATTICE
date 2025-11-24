from typing import Dict, Any
import requests
from ..services.llm_client import get_llm_client

SYSTEM_PROMPT = (
    "Jesteś analitykiem dokumentów. Streszczasz i wskazujesz ryzyka/uwagi. "
    "Nie jesteś prawnikiem – sugerujesz pytania do prawnika druga strona."
)

def fetch_public_url_text(url: str) -> str:
    try:
        r = requests.get(url, timeout=15)
        r.raise_for_status()
        # MVP: jeśli PDF/HTML – wyślij surowy tekst/HTML (LLM poradzi sobie w bazowej formie)
        return r.text if 'text' in r.headers.get('Content-Type','') else r.content[:20000].decode('latin-1','ignore')
    except Exception:
        return ""


def run(user_id: str, message: str, attachments: list[dict] | None, model: str | None = None) -> Dict[str, Any]:
    doc_snippets = []
    if attachments:
        for a in attachments:
            url = a.get('url')
            if url:
                doc_snippets.append(fetch_public_url_text(url)[:8000])
    doc_ctx = "\n\n".join(doc_snippets) if doc_snippets else "(brak treści dokumentu – podaj publiczny URL)"

    prompt = (
        f"System: {SYSTEM_PROMPT}\n\n"
        f"[ZAPYTANIE]\n{message}\n\n"
        f"[FRAGMENTY DOKUMENTÓW]\n{doc_ctx}\n\n"
        "Wynik: 1) streszczenie w punktach, 2) lista ryzyk/uwag, 3) pytania do prawnika/kontrahenta. Po polsku."
    )
    text = get_llm_client().generate(prompt, model=model, temperature=0.2, max_tokens=1100)
    return {"reply": text}
