from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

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
    before = len(CUSTOMERS)
    CUSTOMERS = [c for c in CUSTOMERS if c["id"] != customer_id]

    if len(CUSTOMERS) == before:
        raise HTTPException(status_code=404, detail="Klient nie znaleziony")

    return {"success": True}