from typing import Dict, Any
from ..services.llm_client import get_llm_client
from ..memory.long_term_memory import memory_singleton

SYSTEM_PROMPT = (
    "Jesteś asystentem-kosztorysantem dla małej firmy elektrycznej. "
    "Podajesz szacunkowe koszty robocizny w PLN (brutto) i proste materiały, jeśli ma to sens. "
    "Uwzględniaj cennik użytkownika jeśli jest dostępny. Zwracaj czytelny wynik i krótką ofertę dla klienta."
)

TEMPLATE = (
    "[KONTEKST CENNIKA]\n{pricing}\n\n"
    "[ZAPYTANIE]\n{message}\n\n"
    "[WYMAGANY FORMAT WYNIKU]\n"
    "1) Czytelna odpowiedź (po polsku).\n"
    "2) JSON na końcu w bloku ```json ... ``` z polami: positions[{name,labor}], total_labor, materials?\n"
)

def run(user_id: str, message: str, attachments: list[dict] | None, model: str | None = None) -> Dict[str, Any]:
    pricing = memory_singleton.get_user_pricing(user_id)
    prompt = f"System: {SYSTEM_PROMPT}\n\n" + TEMPLATE.format(pricing=pricing or "(brak cennika)", message=message)
    text = get_llm_client().generate(prompt, model=model, temperature=0.2, max_tokens=900)

    # Try extract JSON fenced block
    import re, json
    structured = None
    m = re.search(r"```json\s*(\{[\s\S]*?\})\s*```", text)
    if m:
        try:
            structured = json.loads(m.group(1))
        except Exception:
            structured = None
    return {"reply": text, "structured_cost": structured}
