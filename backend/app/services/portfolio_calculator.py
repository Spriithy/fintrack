"""
Portfolio calculation service with FIFO cost basis tracking.
"""
from collections import defaultdict
from datetime import datetime
from decimal import Decimal
from sqlalchemy.orm import Session

from app.models import Transaction, Asset
from app.schemas.portfolio_summary import (
    PositionSummary,
    PortfolioSummary,
    AssetDividend,
    MonthlyDividend,
    DividendSummaryResponse,
)


class PortfolioCalculator:
    """
    Computes portfolio metrics from transactions using FIFO cost basis method.
    """

    def __init__(self, db: Session, portfolio_id: int, currency: str = "EUR"):
        self.db = db
        self.portfolio_id = portfolio_id
        self.currency = currency
        self._transactions: list[Transaction] | None = None

    def _get_transactions(self) -> list[Transaction]:
        """Fetch and cache all transactions for this portfolio."""
        if self._transactions is None:
            self._transactions = (
                self.db.query(Transaction)
                .filter(Transaction.portfolio_id == self.portfolio_id)
                .order_by(Transaction.execution_date, Transaction.id)
                .all()
            )
        return self._transactions

    def compute_cash_balance(self) -> Decimal:
        """
        Calculate cash balance from transactions.

        Cash = DEPOSIT - WITHDRAWAL - (BUY amount + fees + taxes)
               + (SELL amount - fees - taxes) + DIVIDEND + INTEREST - FEE
        """
        transactions = self._get_transactions()
        cash = Decimal("0")

        for tx in transactions:
            if tx.type == "DEPOSIT":
                cash += tx.amount
            elif tx.type == "WITHDRAWAL":
                cash -= tx.amount
            elif tx.type == "BUY":
                # BUY: we pay amount + fees + taxes
                cash -= tx.amount + tx.fees + tx.taxes
            elif tx.type == "SELL":
                # SELL: we receive amount - fees - taxes
                cash += tx.amount - tx.fees - tx.taxes
            elif tx.type in ("DIVIDEND", "INTEREST"):
                # Dividend/Interest: we receive amount (taxes already deducted in amount typically)
                cash += tx.amount - tx.taxes
            elif tx.type == "FEE":
                cash -= tx.amount

        return cash

    def compute_positions(self) -> list[PositionSummary]:
        """
        Compute open positions using FIFO cost basis.

        Returns only positions with quantity > 0.
        """
        transactions = self._get_transactions()

        # Group transactions by asset
        by_asset: dict[int, list[Transaction]] = defaultdict(list)
        for tx in transactions:
            if tx.asset_id is not None:
                by_asset[tx.asset_id].append(tx)

        positions = []
        for asset_id, asset_txs in by_asset.items():
            position = self._compute_position_fifo(asset_id, asset_txs)
            if position is not None and position.quantity > 0:
                positions.append(position)

        return positions

    def _compute_position_fifo(
        self, asset_id: int, transactions: list[Transaction]
    ) -> PositionSummary | None:
        """
        Compute position metrics using FIFO (First In, First Out).

        Algorithm:
        1. Maintain a queue of purchase lots: [[remaining_qty, unit_cost]]
        2. On BUY: append new lot with (quantity, (amount + fees + taxes) / quantity)
        3. On SELL: dequeue from oldest lots, compute realized P&L
        4. Track dividends separately
        """
        # Get asset info
        asset = self.db.query(Asset).filter(Asset.id == asset_id).first()
        if asset is None:
            return None

        lots: list[list[Decimal]] = []  # [[remaining_qty, unit_cost], ...]
        total_dividends = Decimal("0")
        realized_pnl = Decimal("0")

        # Sort by execution date, then by id for stable ordering
        sorted_txs = sorted(transactions, key=lambda t: (t.execution_date, t.id))

        for tx in sorted_txs:
            if tx.type == "BUY" and tx.quantity and tx.quantity > 0:
                # Total cost includes amount + fees + taxes
                total_cost = tx.amount + tx.fees + tx.taxes
                unit_cost = total_cost / tx.quantity
                lots.append([tx.quantity, unit_cost])

            elif tx.type == "SELL" and tx.quantity and tx.quantity > 0:
                # FIFO: sell from oldest lots first
                sell_proceeds = tx.amount - tx.fees - tx.taxes
                qty_to_sell = tx.quantity
                cost_of_sold = Decimal("0")

                while qty_to_sell > 0 and lots:
                    lot_qty, lot_cost = lots[0]
                    if lot_qty <= qty_to_sell:
                        # Consume entire lot
                        cost_of_sold += lot_qty * lot_cost
                        qty_to_sell -= lot_qty
                        lots.pop(0)
                    else:
                        # Partial lot consumption
                        cost_of_sold += qty_to_sell * lot_cost
                        lots[0][0] -= qty_to_sell
                        qty_to_sell = Decimal("0")

                # Realized P&L = proceeds - cost basis of sold shares
                realized_pnl += sell_proceeds - cost_of_sold

            elif tx.type == "DIVIDEND":
                total_dividends += tx.amount - tx.taxes

        # Calculate remaining position
        remaining_qty = sum(lot[0] for lot in lots)
        total_cost_basis = sum(lot[0] * lot[1] for lot in lots)

        if remaining_qty > 0:
            average_cost = total_cost_basis / remaining_qty
        else:
            average_cost = Decimal("0")

        # Yield on cost = (dividends / cost basis) * 100
        if total_cost_basis > 0:
            yield_on_cost = (total_dividends / total_cost_basis) * 100
        else:
            yield_on_cost = Decimal("0")

        return PositionSummary(
            asset_id=asset_id,
            symbol=asset.symbol,
            name=asset.name,
            asset_type=asset.asset_type,
            quantity=remaining_qty,
            average_cost=round(average_cost, 4),
            total_cost_basis=round(total_cost_basis, 2),
            total_dividends=round(total_dividends, 2),
            realized_pnl=round(realized_pnl, 2),
            yield_on_cost=round(yield_on_cost, 2),
        )

    def compute_summary(self) -> PortfolioSummary:
        """Compute complete portfolio summary."""
        positions = self.compute_positions()
        cash_balance = self.compute_cash_balance()

        total_cost_basis = sum(p.total_cost_basis for p in positions)
        total_dividends = sum(p.total_dividends for p in positions)
        total_realized_pnl = sum(p.realized_pnl for p in positions)

        # Total value = cash + invested amount (cost basis)
        total_value = cash_balance + total_cost_basis

        return PortfolioSummary(
            portfolio_id=self.portfolio_id,
            currency=self.currency,
            total_cost_basis=round(total_cost_basis, 2),
            cash_balance=round(cash_balance, 2),
            total_value=round(total_value, 2),
            total_dividends=round(total_dividends, 2),
            total_realized_pnl=round(total_realized_pnl, 2),
            positions=positions,
        )

    def compute_monthly_dividends(self, year: int | None = None) -> DividendSummaryResponse:
        """
        Compute monthly dividend breakdown by asset.

        Args:
            year: Year to filter by. Defaults to current year.
        """
        if year is None:
            year = datetime.now().year

        transactions = self._get_transactions()

        # Filter dividend transactions for the specified year
        dividend_txs = [
            tx for tx in transactions
            if tx.type == "DIVIDEND" and tx.execution_date.year == year
        ]

        # Group by month and asset
        monthly_data: dict[str, dict[int, Decimal]] = defaultdict(lambda: defaultdict(Decimal))
        asset_info: dict[int, str] = {}  # asset_id -> symbol

        for tx in dividend_txs:
            month_key = tx.execution_date.strftime("%Y-%m")
            amount = tx.amount - tx.taxes  # Net dividend

            if tx.asset_id:
                monthly_data[month_key][tx.asset_id] += amount
                if tx.asset_id not in asset_info and tx.asset:
                    asset_info[tx.asset_id] = tx.asset.symbol

        # Build response structure
        months = []
        total_year = Decimal("0")

        # Generate all 12 months for the year
        for month_num in range(1, 13):
            month_key = f"{year}-{month_num:02d}"
            by_asset = []
            month_total = Decimal("0")

            if month_key in monthly_data:
                for asset_id, amount in monthly_data[month_key].items():
                    symbol = asset_info.get(asset_id, "Unknown")
                    by_asset.append(AssetDividend(
                        asset_id=asset_id,
                        symbol=symbol,
                        amount=round(amount, 2),
                    ))
                    month_total += amount

            total_year += month_total
            months.append(MonthlyDividend(
                month=month_key,
                total=round(month_total, 2),
                by_asset=by_asset,
            ))

        return DividendSummaryResponse(
            portfolio_id=self.portfolio_id,
            year=year,
            months=months,
            total_year=round(total_year, 2),
        )
