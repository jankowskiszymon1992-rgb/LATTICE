from fastapi import FastAPI, APIRouter, HTTPException
from pydantic import BaseModel

from backend.api.chat_controller import router as chat_router
from backend.api.job_ads_controller import router as job_ads_router
from backend.api.notes_controller import router as notes_router
from backend.api.voice_controller import router as voice_router

app = FastAPI()

router = APIRouter(prefix="/api/customers", tags=["customers"])

# Prosta baza danych w pamięci
CUSTOMERS: list[dict] = []
counter: int = 1


class Customer(BaseModel):
    name: str
    phone: str = ""
    email: str = ""
    address: str = ""


@router.get("/")
def get_customers():
    return CUSTOMERS


@router.post("/")
def add_customer(customer: Customer):
    global counter
    new_customer = customer.dict()
    new_customer["id"] = counter
    counter += 1
    CUSTOMERS.append(new_customer)
    return {"success": True, "customer": new_customer}


@router.delete("/{customer_id}")
def delete_customer(customer_id: int):
    global CUSTOMERS

# Include new routers
app.include_router(chat_router)
app.include_router(job_ads_router)
app.include_router(notes_router)
app.include_router(voice_router)
# keep legacy customers router as well
app.include_router(router)

    before = len(CUSTOMERS)
    CUSTOMERS = [c for c in CUSTOMERS if c["id"] != customer_id]

    if len(CUSTOMERS) == before:
        raise HTTPException(status_code=404, detail="Klient nie znaleziony")

    return {"success": True}