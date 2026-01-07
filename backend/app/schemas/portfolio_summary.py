from decimal import Decimal
from pydantic import BaseModel


class PositionSummary(BaseModel):
    """Summary of a single open position."""
    asset_id: int
    symbol: str
    name: str
    asset_type: str
    quantity: Decimal
    average_cost: Decimal
    total_cost_basis: Decimal
    total_dividends: Decimal
    realized_pnl: Decimal
    yield_on_cost: Decimal  # Percentage

    model_config = {"from_attributes": True}


class PortfolioSummary(BaseModel):
    """Complete portfolio summary with positions."""
    portfolio_id: int
    currency: str
    total_cost_basis: Decimal
    cash_balance: Decimal
    total_value: Decimal
    total_dividends: Decimal
    total_realized_pnl: Decimal
    positions: list[PositionSummary]

    model_config = {"from_attributes": True}


class AssetDividend(BaseModel):
    """Dividend amount for a single asset in a month."""
    asset_id: int
    symbol: str
    amount: Decimal


class MonthlyDividend(BaseModel):
    """Dividend summary for a single month."""
    month: str  # YYYY-MM format
    total: Decimal
    by_asset: list[AssetDividend]


class DividendSummaryResponse(BaseModel):
    """Monthly dividend summary for a portfolio."""
    portfolio_id: int
    year: int
    months: list[MonthlyDividend]
    total_year: Decimal

    model_config = {"from_attributes": True}
