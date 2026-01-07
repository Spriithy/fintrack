from decimal import Decimal
from pydantic import BaseModel


class PositionSummary(BaseModel):
    """Summary of a single open position."""
    asset_id: int
    symbol: str
    name: str
    asset_type: str
    asset_currency: str  # Native currency of the asset (e.g., USD for US stocks)
    quantity: Decimal
    average_cost: Decimal  # In asset's native currency
    total_cost_basis: Decimal  # In portfolio's base currency
    total_dividends: Decimal  # In portfolio's base currency
    total_dividends_native: Decimal  # In asset's native currency
    realized_pnl: Decimal
    yield_on_cost: Decimal  # Percentage

    model_config = {"from_attributes": True}


class CashBalance(BaseModel):
    """Cash balance in a specific currency."""
    currency: str
    amount: Decimal
    amount_in_base: Decimal  # Converted to portfolio base currency
    fx_rate: Decimal | None = None  # Rate used for conversion (None if base currency)


class PortfolioSummary(BaseModel):
    """Complete portfolio summary with positions."""
    portfolio_id: int
    currency: str  # Portfolio base currency
    total_cost_basis: Decimal  # In base currency
    cash_balance: Decimal  # Total cash in base currency (for backwards compat)
    cash_balances: list[CashBalance]  # Per-currency breakdown
    total_value: Decimal  # In base currency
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
