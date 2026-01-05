from datetime import datetime, date as date_type
from decimal import Decimal
from typing import Literal
from pydantic import BaseModel

TransactionType = Literal["BUY", "SELL", "DIVIDEND", "DEPOSIT", "WITHDRAWAL", "FEE"]


class TransactionBase(BaseModel):
    date: date_type
    type: TransactionType
    symbol: str | None = None
    quantity: Decimal | None = None
    price: Decimal | None = None
    amount: Decimal
    currency: str = "EUR"
    fees: Decimal = Decimal("0")
    notes: str | None = None


class TransactionCreate(TransactionBase):
    portfolio_id: int


class TransactionUpdate(BaseModel):
    date: date_type | None = None
    type: TransactionType | None = None
    symbol: str | None = None
    quantity: Decimal | None = None
    price: Decimal | None = None
    amount: Decimal | None = None
    currency: str | None = None
    fees: Decimal | None = None
    notes: str | None = None


class TransactionResponse(TransactionBase):
    id: int
    portfolio_id: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
