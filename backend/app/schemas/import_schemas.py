"""Schemas for import operations."""

from datetime import date
from decimal import Decimal
from typing import Literal
from pydantic import BaseModel


class ImportResultItemResponse(BaseModel):
    """Single import result item."""

    row_number: int
    status: Literal["success", "error", "skipped"]
    transaction_type: str
    symbol: str | None = None
    amount: Decimal
    error_message: str | None = None


class ImportResultResponse(BaseModel):
    """Import operation result."""

    total_rows: int
    success_count: int
    error_count: int
    skipped_count: int
    items: list[ImportResultItemResponse] = []
    created_assets: list[str] = []
    created_transaction_ids: list[int] = []


class PreviewItemResponse(BaseModel):
    """Single preview item showing what will be imported."""

    row_number: int
    transaction_type: str
    execution_date: date
    symbol: str | None = None
    quantity: Decimal | None = None
    price: Decimal | None = None
    amount: Decimal
    currency: str
    fees: Decimal
    taxes: Decimal
    fx_rate: Decimal | None = None
    notes: str | None = None
    asset_exists: bool
    isin: str | None = None


class OpenPositionResponse(BaseModel):
    """Open position from broker report for verification."""

    symbol: str
    quantity: Decimal
    currency: str
    cost_basis: Decimal
    market_value: Decimal
    unrealized_pnl: Decimal


class CashSummaryResponse(BaseModel):
    """Cash summary from broker report for verification."""

    currency: str
    ending_cash: Decimal
    total_deposits: Decimal
    total_withdrawals: Decimal
    total_dividends: Decimal
    total_withholding_tax: Decimal
    total_commissions: Decimal


class PreviewResultResponse(BaseModel):
    """Preview of what will be imported (dry run)."""

    total_rows: int
    items: list[PreviewItemResponse] = []
    new_assets: list[str] = []
    errors: list[str] = []
    # Verification data from the report
    open_positions: list[OpenPositionResponse] = []
    cash_summary: list[CashSummaryResponse] = []
