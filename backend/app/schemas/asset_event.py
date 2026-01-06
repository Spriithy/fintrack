from datetime import datetime, date as date_type
from pydantic import BaseModel


class AssetEventBase(BaseModel):
    asset_id: int
    event_type: str  # SPLIT, REVERSE_SPLIT, SYMBOL_CHANGE
    effective_date: date_type
    ratio_from: int = 1
    ratio_to: int = 1
    notes: str | None = None


class AssetEventCreate(AssetEventBase):
    pass


class AssetEventUpdate(BaseModel):
    event_type: str | None = None
    effective_date: date_type | None = None
    ratio_from: int | None = None
    ratio_to: int | None = None
    notes: str | None = None


class AssetEventResponse(AssetEventBase):
    id: int
    created_at: datetime

    model_config = {"from_attributes": True}
