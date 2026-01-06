from datetime import datetime, date as date_type
from pydantic import BaseModel


class PortfolioBase(BaseModel):
    name: str
    broker: str
    account_type: str
    currency: str = "EUR"
    opened_at: date_type | None = None


class PortfolioCreate(PortfolioBase):
    pass


class PortfolioUpdate(BaseModel):
    name: str | None = None
    broker: str | None = None
    account_type: str | None = None
    currency: str | None = None
    opened_at: date_type | None = None


class PortfolioResponse(PortfolioBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
