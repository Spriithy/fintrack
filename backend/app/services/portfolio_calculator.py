"""
Portfolio calculation service with FIFO cost basis tracking.
"""
from collections import defaultdict
from datetime import date, datetime
from decimal import Decimal
from sqlalchemy.orm import Session

from app.models import Transaction, Asset
from app.schemas.portfolio_summary import (
    PositionSummary,
    PortfolioSummary,
    CashBalance,
    DividendByGroup,
    MonthlyDividend,
    DividendSummaryResponse,
    CostsSummaryResponse,
)
from app.utils.ecb_rates import get_ecb_rate


class PortfolioCalculator:
    """
    Computes portfolio metrics from transactions using FIFO cost basis method.
    """

    def __init__(self, db: Session, portfolio_id: int, currency: str = "EUR"):
        self.db = db
        self.portfolio_id = portfolio_id
        self.currency = currency
        self._transactions: list[Transaction] | None = None

    def _to_base_currency(self, amount: Decimal, tx: Transaction) -> Decimal:
        """
        Convert amount to portfolio base currency using fx_rate.

        fx_rate is stored as EUR/USD (1 EUR = fx_rate USD).
        For USD transactions: EUR_amount = USD_amount / fx_rate
        """
        if tx.currency == self.currency:
            return amount
        if tx.fx_rate and tx.fx_rate > 0:
            # Convert foreign currency to base currency
            return amount / tx.fx_rate
        # No conversion available, use raw amount (may be inaccurate)
        return amount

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

    def compute_cash_balances(self) -> dict[str, Decimal]:
        """
        Calculate cash balances per currency from transactions.

        Returns a dict mapping currency code to balance in that currency.
        This preserves the actual multi-currency nature of the portfolio
        (e.g., IBKR accounts with separate EUR and USD cash).

        Cash = DEPOSIT - WITHDRAWAL - (BUY amount + fees + taxes)
               + (SELL amount - fees - taxes) + DIVIDEND + INTEREST - FEE
        """
        transactions = self._get_transactions()
        balances: dict[str, Decimal] = defaultdict(Decimal)

        for tx in transactions:
            currency = tx.currency
            amount = tx.amount
            fees = tx.fees
            taxes = tx.taxes

            if tx.type == "DEPOSIT":
                balances[currency] += amount
            elif tx.type == "WITHDRAWAL":
                balances[currency] -= amount
            elif tx.type == "BUY":
                # BUY: we pay amount + fees + taxes
                balances[currency] -= amount + fees + taxes
            elif tx.type == "SELL":
                # SELL: we receive amount - fees - taxes
                balances[currency] += amount - fees - taxes
            elif tx.type in ("DIVIDEND", "INTEREST"):
                # Dividend/Interest: we receive amount (taxes already deducted in amount typically)
                balances[currency] += amount - taxes
            elif tx.type == "FEE":
                balances[currency] -= amount
            elif tx.type == "OPTION_PREMIUM":
                # Option premium: positive = received, negative = paid
                balances[currency] += amount - fees
            elif tx.type == "FOREX":
                # Forex: amount is already signed (negative = outflow, positive = inflow)
                balances[currency] += amount - fees
            elif tx.type == "TRANSFER":
                # TRANSFER: incoming securities from another broker, no cash impact
                pass  # No cash movement

        # Remove zero balances
        return {k: v for k, v in balances.items() if v != 0}

    def _get_current_fx_rate(self, currency: str) -> Decimal | None:
        """
        Get current FX rate for converting currency to base currency.

        Uses ECB rates for current conversion (display purposes).
        """
        if currency == self.currency:
            return Decimal("1")

        if currency == "USD" and self.currency == "EUR":
            return get_ecb_rate(date.today())

        return None

    def compute_cash_balance(self) -> Decimal:
        """
        Calculate total cash balance in base currency.

        This is a convenience method that sums all currency balances
        converted to the portfolio's base currency.
        """
        balances = self.compute_cash_balances()
        total = Decimal("0")

        for currency, amount in balances.items():
            if currency == self.currency:
                total += amount
            else:
                fx_rate = self._get_current_fx_rate(currency)
                if fx_rate and fx_rate > 0:
                    total += amount / fx_rate
                else:
                    # Fallback: use raw amount (shouldn't happen with ECB)
                    total += amount

        return total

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
        1. Maintain two queues of purchase lots:
           - lots_native: [[remaining_qty, unit_cost_native]] for average_cost in asset currency
           - lots_base: [[remaining_qty, unit_cost_base]] for total_cost_basis in portfolio currency
        2. On BUY: append new lot to both queues
        3. On SELL: dequeue from oldest lots, compute realized P&L
        4. Track dividends separately
        """
        # Get asset info
        asset = self.db.query(Asset).filter(Asset.id == asset_id).first()
        if asset is None:
            return None

        # Two sets of lots: native currency for avg cost, base currency for cost basis
        lots_native: list[list[Decimal]] = []  # [[remaining_qty, unit_cost_native], ...]
        lots_base: list[list[Decimal]] = []  # [[remaining_qty, unit_cost_base], ...]
        total_dividends = Decimal("0")  # In base currency
        total_dividends_native = Decimal("0")  # In asset's native currency
        realized_pnl = Decimal("0")

        # Sort by execution date, then by id for stable ordering
        sorted_txs = sorted(transactions, key=lambda t: (t.execution_date, t.id))

        for tx in sorted_txs:
            # Amounts in base currency (for portfolio totals)
            amount_base = self._to_base_currency(tx.amount, tx)
            fees_base = self._to_base_currency(tx.fees, tx)
            taxes_base = self._to_base_currency(tx.taxes, tx)

            # Amounts in native currency (for per-share cost)
            # Use price * quantity when available (price is in asset's native currency)
            # This handles foreign currency trades where amount is in settlement currency
            if tx.price and tx.quantity:
                amount_native = tx.price * tx.quantity
            else:
                amount_native = tx.amount
            fees_native = tx.fees
            taxes_native = tx.taxes

            if tx.type == "BUY" and tx.quantity and tx.quantity > 0:
                # Native currency unit cost (for display)
                total_cost_native = amount_native + fees_native + taxes_native
                unit_cost_native = total_cost_native / tx.quantity
                lots_native.append([tx.quantity, unit_cost_native])

                # Base currency unit cost (for portfolio totals)
                total_cost_base = amount_base + fees_base + taxes_base
                unit_cost_base = total_cost_base / tx.quantity
                lots_base.append([tx.quantity, unit_cost_base])

            elif tx.type == "TRANSFER" and tx.quantity and tx.quantity > 0:
                # TRANSFER: incoming securities from another broker
                # Amount represents the cost basis (price * quantity)
                # No fees or taxes since no cash was exchanged
                total_cost_native = amount_native
                unit_cost_native = total_cost_native / tx.quantity
                lots_native.append([tx.quantity, unit_cost_native])

                # Base currency unit cost (for portfolio totals)
                total_cost_base = amount_base
                unit_cost_base = total_cost_base / tx.quantity
                lots_base.append([tx.quantity, unit_cost_base])

            elif tx.type == "SELL" and tx.quantity and tx.quantity > 0:
                # FIFO: sell from oldest lots first
                sell_proceeds = amount_base - fees_base - taxes_base
                qty_to_sell = tx.quantity
                cost_of_sold = Decimal("0")

                while qty_to_sell > 0 and lots_base:
                    lot_qty, lot_cost = lots_base[0]
                    if lot_qty <= qty_to_sell:
                        # Consume entire lot
                        cost_of_sold += lot_qty * lot_cost
                        qty_to_sell -= lot_qty
                        lots_base.pop(0)
                        lots_native.pop(0)
                    else:
                        # Partial lot consumption
                        cost_of_sold += qty_to_sell * lot_cost
                        lots_base[0][0] -= qty_to_sell
                        lots_native[0][0] -= qty_to_sell
                        qty_to_sell = Decimal("0")

                # Realized P&L = proceeds - cost basis of sold shares
                realized_pnl += sell_proceeds - cost_of_sold

            elif tx.type == "DIVIDEND":
                total_dividends += amount_base - taxes_base
                total_dividends_native += amount_native - taxes_native

        # Calculate remaining position
        remaining_qty = sum(lot[0] for lot in lots_base)
        total_cost_basis = sum(lot[0] * lot[1] for lot in lots_base)
        total_cost_native = sum(lot[0] * lot[1] for lot in lots_native)

        if remaining_qty > 0:
            average_cost = total_cost_native / remaining_qty  # In asset's native currency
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
            asset_currency=asset.currency,
            quantity=remaining_qty,
            average_cost=round(average_cost, 4),
            total_cost_basis=round(total_cost_basis, 2),
            total_dividends=round(total_dividends, 2),
            total_dividends_native=round(total_dividends_native, 2),
            realized_pnl=round(realized_pnl, 2),
            yield_on_cost=round(yield_on_cost, 2),
        )

    def compute_total_costs(self) -> tuple[Decimal, Decimal]:
        """
        Compute total fees and taxes across all transactions.

        Returns (total_fees, total_taxes) in base currency.
        """
        transactions = self._get_transactions()
        total_fees = Decimal("0")
        total_taxes = Decimal("0")

        for tx in transactions:
            fees_base = self._to_base_currency(tx.fees, tx)
            taxes_base = self._to_base_currency(tx.taxes, tx)
            total_fees += fees_base
            total_taxes += taxes_base

        return total_fees, total_taxes

    def compute_summary(self) -> PortfolioSummary:
        """Compute complete portfolio summary."""
        positions = self.compute_positions()

        # Get per-currency cash balances
        raw_balances = self.compute_cash_balances()

        # Build CashBalance objects with conversion info
        cash_balances: list[CashBalance] = []
        total_cash_in_base = Decimal("0")

        for currency, amount in raw_balances.items():
            if currency == self.currency:
                # Base currency - no conversion needed
                cash_balances.append(CashBalance(
                    currency=currency,
                    amount=round(amount, 2),
                    amount_in_base=round(amount, 2),
                    fx_rate=None,
                ))
                total_cash_in_base += amount
            else:
                # Foreign currency - convert using current ECB rate
                fx_rate = self._get_current_fx_rate(currency)
                if fx_rate and fx_rate > 0:
                    amount_in_base = amount / fx_rate
                else:
                    amount_in_base = amount  # Fallback
                    fx_rate = None

                cash_balances.append(CashBalance(
                    currency=currency,
                    amount=round(amount, 2),
                    amount_in_base=round(amount_in_base, 2),
                    fx_rate=round(fx_rate, 4) if fx_rate else None,
                ))
                total_cash_in_base += amount_in_base

        total_cost_basis = sum(p.total_cost_basis for p in positions)
        total_dividends = sum(p.total_dividends for p in positions)
        total_realized_pnl = sum(p.realized_pnl for p in positions)
        total_fees, total_taxes = self.compute_total_costs()

        # Total value = cash + invested amount (cost basis)
        total_value = total_cash_in_base + total_cost_basis

        return PortfolioSummary(
            portfolio_id=self.portfolio_id,
            currency=self.currency,
            total_cost_basis=round(total_cost_basis, 2),
            cash_balance=round(total_cash_in_base, 2),
            cash_balances=cash_balances,
            total_value=round(total_value, 2),
            total_dividends=round(total_dividends, 2),
            total_realized_pnl=round(total_realized_pnl, 2),
            total_fees=round(total_fees, 2),
            total_taxes=round(total_taxes, 2),
            positions=positions,
        )

    def _subtract_months(self, d: date, months: int) -> date:
        """Subtract months from a date, handling year boundaries."""
        year = d.year
        month = d.month - months
        while month < 1:
            month += 12
            year -= 1
        # Clamp day to valid range for target month
        import calendar
        max_day = calendar.monthrange(year, month)[1]
        day = min(d.day, max_day)
        return date(year, month, day)

    def compute_monthly_dividends(
        self,
        year: int | None = None,
        period: str = "year",
        smoothing: str = "none",
    ) -> DividendSummaryResponse:
        """
        Compute monthly dividend breakdown by asset.

        Args:
            year: Year to filter by (only used when period="year"). Defaults to current year.
            period: One of "year", "last_12_months", or "all_time".
            smoothing: "none" for raw values, "ttm" for trailing twelve months sum.
        """
        transactions = self._get_transactions()
        today = date.today()

        # For TTM smoothing, we need extra historical data
        lookback_months = 11 if smoothing == "ttm" else 0

        # Determine the time range based on period
        if period == "last_12_months":
            # Rolling 12 months ending with current month
            data_start = self._subtract_months(today, 11 + lookback_months).replace(day=1)
            end_date = today
            period_label = "12 derniers mois"
            response_year = None
        elif period == "all_time":
            # All dividends ever
            data_start = None
            end_date = None
            period_label = "Tout l'historique"
            response_year = None
        else:
            # Default: specific year
            if year is None:
                year = today.year
            display_start = date(year, 1, 1)
            data_start = self._subtract_months(display_start, lookback_months)
            end_date = date(year, 12, 31)
            period_label = str(year)
            response_year = year

        # Filter dividend transactions - fetch extra data for TTM if needed
        dividend_txs = [
            tx for tx in transactions
            if tx.type == "DIVIDEND"
            and (data_start is None or tx.execution_date >= data_start)
            and (end_date is None or tx.execution_date <= end_date)
        ]

        # Build asset info lookup
        asset_symbols: dict[int, str] = {}
        for tx in dividend_txs:
            if tx.asset_id and tx.asset_id not in asset_symbols and tx.asset:
                asset_symbols[tx.asset_id] = tx.asset.symbol

        # Group by month and asset symbol
        monthly_data: dict[str, dict[str, Decimal]] = defaultdict(lambda: defaultdict(Decimal))

        for tx in dividend_txs:
            month_key = tx.execution_date.strftime("%Y-%m")
            amount = self._to_base_currency(tx.amount, tx)
            taxes = self._to_base_currency(tx.taxes, tx)
            net_amount = amount - taxes

            if tx.asset_id and tx.asset_id in asset_symbols:
                symbol = asset_symbols[tx.asset_id]
                monthly_data[month_key][symbol] += net_amount

        # Generate the appropriate month list based on period
        if period == "last_12_months":
            month_keys = []
            for i in range(11, -1, -1):
                month_date = self._subtract_months(today, i)
                month_keys.append(month_date.strftime("%Y-%m"))
        elif period == "all_time":
            # Get all unique months, sorted
            all_months = set(monthly_data.keys())
            month_keys = sorted(all_months)
        else:
            month_keys = [f"{year}-{m:02d}" for m in range(1, 13)]

        # Apply TTM smoothing if requested
        if smoothing == "ttm" and month_keys:
            # Get all months we have data for (including lookback)
            all_data_months = sorted(monthly_data.keys())

            # For each display month, sum the trailing 12 months
            smoothed_data: dict[str, dict[str, Decimal]] = defaultdict(lambda: defaultdict(Decimal))

            for month_key in month_keys:
                # Find the 12 months ending with this month
                month_idx = None
                for idx, m in enumerate(all_data_months):
                    if m == month_key:
                        month_idx = idx
                        break

                if month_idx is not None:
                    # Sum trailing 12 months (or fewer if not enough history)
                    start_idx = max(0, month_idx - 11)
                    for i in range(start_idx, month_idx + 1):
                        trailing_month = all_data_months[i]
                        for symbol, amount in monthly_data[trailing_month].items():
                            smoothed_data[month_key][symbol] += amount
                else:
                    # Month not in data, calculate from available trailing months
                    for trailing_month in all_data_months:
                        if trailing_month <= month_key:
                            # Check if within 12 month window
                            t_year, t_month = map(int, trailing_month.split('-'))
                            m_year, m_month = map(int, month_key.split('-'))
                            months_diff = (m_year - t_year) * 12 + (m_month - t_month)
                            if 0 <= months_diff < 12:
                                for symbol, amount in monthly_data[trailing_month].items():
                                    smoothed_data[month_key][symbol] += amount

            monthly_data = smoothed_data

        # Build response structure
        months = []

        for month_key in month_keys:
            by_group = []
            month_total = Decimal("0")

            if month_key in monthly_data:
                for symbol, amount in monthly_data[month_key].items():
                    by_group.append(DividendByGroup(
                        key=symbol,
                        amount=round(amount, 2),
                    ))
                    month_total += amount

            months.append(MonthlyDividend(
                month=month_key,
                total=round(month_total, 2),
                by_group=by_group,
            ))

        # For total, use the last month's TTM value if smoothing, otherwise sum all
        if smoothing == "ttm" and months:
            total_period = Decimal(str(months[-1].total))
        else:
            total_period = sum(Decimal(str(m.total)) for m in months)

        return DividendSummaryResponse(
            portfolio_id=self.portfolio_id,
            period=period,
            period_label=period_label,
            smoothing=smoothing,
            year=response_year,
            months=months,
            total_period=round(total_period, 2),
        )

    def compute_costs(self, period: str = "all_time") -> CostsSummaryResponse:
        """
        Compute costs (fees and taxes) for a portfolio.

        Args:
            period: "all_time" for all costs, "ttm" for trailing twelve months.
        """
        transactions = self._get_transactions()
        today = date.today()

        # Filter by period
        if period == "ttm":
            start_date = self._subtract_months(today, 11).replace(day=1)
            filtered_txs = [
                tx for tx in transactions
                if tx.execution_date >= start_date
            ]
            period_label = "12 derniers mois"
        else:
            filtered_txs = transactions
            period_label = "Tout l'historique"

        # Sum fees and taxes
        total_fees = Decimal("0")
        total_taxes = Decimal("0")

        for tx in filtered_txs:
            fees_base = self._to_base_currency(tx.fees, tx)
            taxes_base = self._to_base_currency(tx.taxes, tx)
            total_fees += fees_base
            total_taxes += taxes_base

        total_costs = total_fees + total_taxes

        return CostsSummaryResponse(
            portfolio_id=self.portfolio_id,
            period=period,
            period_label=period_label,
            total_fees=round(total_fees, 2),
            total_taxes=round(total_taxes, 2),
            total_costs=round(total_costs, 2),
        )
