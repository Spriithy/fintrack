from datetime import datetime, date as date_type
from decimal import Decimal
from typing import Literal
from pydantic import BaseModel

from app.schemas.asset import AssetResponse

TransactionType = Literal["DEPOSIT", "WITHDRAWAL", "BUY", "SELL", "DIVIDEND", "INTEREST", "FEE", "OPTION_PREMIUM", "FOREX", "TRANSFER"]


class TransactionBase(BaseModel):
    type: TransactionType
    execution_date: date_type
    ex_date: date_type | None = None
    asset_id: int | None = None
    quantity: Decimal | None = None
    price: Decimal | None = None
    amount: Decimal
    currency: str = "EUR"
    fees: Decimal = Decimal("0")
    taxes: Decimal = Decimal("0")
    fx_rate: Decimal | None = None
    notes: str | None = None


class TransactionCreate(TransactionBase):
    portfolio_id: int


class TransactionUpdate(BaseModel):
    type: TransactionType | None = None
    execution_date: date_type | None = None
    ex_date: date_type | None = None
    asset_id: int | None = None
    quantity: Decimal | None = None
    price: Decimal | None = None
    amount: Decimal | None = None
    currency: str | None = None
    fees: Decimal | None = None
    taxes: Decimal | None = None
    fx_rate: Decimal | None = None
    notes: str | None = None


class TransactionResponse(TransactionBase):
    id: int
    portfolio_id: int
    created_at: datetime
    updated_at: datetime
    asset: AssetResponse | None = None

    model_config = {"from_attributes": True}
