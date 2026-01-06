from datetime import datetime
from pydantic import BaseModel


class AssetBase(BaseModel):
    symbol: str
    name: str
    asset_type: str  # STOCK, ETF, BOND, OPTION, CRYPTO, FUND, OTHER
    currency: str = "EUR"
    isin: str | None = None
    exchange: str | None = None


class AssetCreate(AssetBase):
    pass


class AssetUpdate(BaseModel):
    symbol: str | None = None
    name: str | None = None
    asset_type: str | None = None
    currency: str | None = None
    isin: str | None = None
    exchange: str | None = None


class AssetResponse(AssetBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
