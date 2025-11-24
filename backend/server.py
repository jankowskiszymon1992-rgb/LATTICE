from __future__ import annotations

from fastapi import FastAPI, APIRouter, HTTPException
from pydantic import BaseModel

# ---- NOWE ROUTERY (AI) ----
from backend.api.chat_controller import router as chat_router
from backend.api.job_ads_controller import router as job_ads_router
from backend.api.notes_controller import router as notes_router

# (Opcjonalnie) Fallback rozpoznawania mowy – tylko jeśli masz ten plik
try:
    from backend.api.voice_controller import router as voice_router  # type: ignore
    HAS_VOICE = True
except Exception:
    HAS_VOICE = False

app = FastAPI(
    title="Elektron Biz Backend",
    version="1.0.0",
)

# ---- LEGACY/ISTNIEJĄCE ROUTERY W TYM PLIKU (zostawiamy) ----
# Poniżej zachowuję Twój poprzedni, prosty router klientów z tego pliku,
# żeby niczego nie utracić przy pełnej podmianie server.py
legacy_router = APIRouter(prefix="/api/customers", tags=["customers"])

# Prosta baza danych w pamięci (jak w poprzednim server.py)
CUSTOMERS: list[dict] = []
counter: int = 1


class Customer(BaseModel):
    name: str
    phone: str = ""
    email: str = ""
    address: str = ""


@legacy_router.get("/")
def get_customers():
    return CUSTOMERS


@legacy_router.post("/")
def add_customer(customer: Customer):
    global counter
    new_customer = customer.dict()
    new_customer["id"] = counter
    counter += 1
    CUSTOMERS.append(new_customer)
    return {"success": True, "customer": new_customer}


@legacy_router.delete("/{customer_id}")
def delete_customer(customer_id: int):
    global CUSTOMERS
    before = len(CUSTOMERS)
    CUSTOMERS = [c for c in CUSTOMERS if c["id"] != customer_id]

    if len(CUSTOMERS) == before:
        raise HTTPException(status_code=404, detail="Klient nie znaleziony")

    return {"success": True}


# ---- REJESTRACJA ROUTERÓW ----
# GŁÓWNY AGENT (AI) – /api/chat
app.include_router(chat_router)

# Ogłoszenia: /api/job-ads
app.include_router(job_ads_router)

# Notatnik „na brudno”: /api/notes
app.include_router(notes_router)

# Voice (Whisper fallback) – tylko jeśli plik istnieje
if HAS_VOICE:
    app.include_router(voice_router)  # /api/voice/transcribe

# Legacy customers router z poprzedniego server.py
app.include_router(legacy_router)


# ---- HEALTHCHECK ----
@app.get("/health", tags=["health"])
async def health():
    return {"status": "ok"}
