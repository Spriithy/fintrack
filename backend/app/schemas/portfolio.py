from datetime import datetime
from pydantic import BaseModel


class PortfolioBase(BaseModel):
    name: str
    broker: str
    currency: str = "EUR"


class PortfolioCreate(PortfolioBase):
    pass


class PortfolioUpdate(BaseModel):
    name: str | None = None
    broker: str | None = None
    currency: str | None = None


class PortfolioResponse(PortfolioBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
