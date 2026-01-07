"""Import service for processing broker file imports."""

from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal
from typing import Literal

from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.models import Asset, Transaction, Portfolio
from app.utils.ibkr_parser import (
    IBKRParser,
    IBKRParseResult,
    ParsedTrade,
    ParsedDividend,
    ParsedCashMovement,
    ParsedInterest,
    ParsedOptionPremium,
    ParsedForexTrade,
    SymbolInfo,
    OpenPosition as ParsedOpenPosition,
    CashSummary as ParsedCashSummary,
)
from app.utils.ecb_rates import get_ecb_rate


@dataclass
class ImportResultItem:
    """Single import result item."""

    row_number: int
    status: Literal["success", "error", "skipped"]
    transaction_type: str
    symbol: str | None
    amount: Decimal
    error_message: str | None = None


@dataclass
class ImportResult:
    """Complete import operation result."""

    total_rows: int = 0
    success_count: int = 0
    error_count: int = 0
    skipped_count: int = 0
    items: list[ImportResultItem] = field(default_factory=list)
    created_assets: list[str] = field(default_factory=list)
    created_transaction_ids: list[int] = field(default_factory=list)


@dataclass
class PreviewItem:
    """Preview item showing what will be imported."""

    row_number: int
    transaction_type: str
    execution_date: date
    symbol: str | None
    quantity: Decimal | None
    price: Decimal | None
    amount: Decimal
    currency: str
    fees: Decimal
    taxes: Decimal
    fx_rate: Decimal | None
    notes: str | None
    asset_exists: bool  # Whether asset already exists in DB
    isin: str | None = None


@dataclass
class PreviewResult:
    """Preview of what will be imported (dry run)."""

    total_rows: int = 0
    items: list[PreviewItem] = field(default_factory=list)
    new_assets: list[str] = field(default_factory=list)  # Assets that will be created
    errors: list[str] = field(default_factory=list)
    # Verification data from the report
    open_positions: list[ParsedOpenPosition] = field(default_factory=list)
    cash_summary: list[ParsedCashSummary] = field(default_factory=list)


class IBKRImportService:
    """Service for importing IBKR activity statements."""

    def __init__(self, db: Session, portfolio_id: int, user_id: int):
        self.db = db
        self.portfolio_id = portfolio_id
        self.user_id = user_id
        self.portfolio = self._get_portfolio()
        self._fx_rates: dict[date, Decimal] = {}
        self._asset_cache: dict[str, Asset] = {}
        self._isin_to_symbol: dict[str, str] = {}
        self._symbol_info: dict[str, SymbolInfo] = {}
        self._row_number = 0

    def _get_portfolio(self) -> Portfolio:
        """Fetch and validate portfolio ownership."""
        portfolio = (
            self.db.query(Portfolio)
            .filter(
                Portfolio.id == self.portfolio_id,
                Portfolio.user_id == self.user_id,
            )
            .first()
        )
        if not portfolio:
            raise ValueError("Portfolio not found or access denied")
        return portfolio

    def import_file(self, file_content: bytes) -> ImportResult:
        """Import IBKR CSV file into portfolio."""
        parser = IBKRParser()
        parsed = parser.parse(file_content)

        result = ImportResult()

        # Add parser errors
        for error in parsed.errors:
            result.items.append(
                ImportResultItem(
                    row_number=0,
                    status="error",
                    transaction_type="PARSE",
                    symbol=None,
                    amount=Decimal("0"),
                    error_message=error,
                )
            )
            result.error_count += 1

        # Build FX rate lookup from forex trades
        self._build_fx_rates(parsed)

        # Build ISIN to symbol mapping from dividends
        self._build_isin_mapping(parsed)

        # Store symbol info for asset type lookup
        self._symbol_info = parsed.symbol_info

        # Load existing assets into cache
        self._load_asset_cache()

        # Process each transaction type
        self._process_trades(parsed, result)
        self._process_dividends(parsed, result)
        self._process_cash_movements(parsed, result)
        self._process_interest(parsed, result)
        self._process_option_premiums(parsed, result)
        self._process_forex_trades(parsed, result)

        # Commit all changes
        self.db.commit()

        # Refresh transaction IDs
        for tx_id in result.created_transaction_ids:
            tx = self.db.query(Transaction).get(tx_id)
            if tx:
                self.db.refresh(tx)

        return result

    def preview_file(self, file_content: bytes) -> PreviewResult:
        """Preview IBKR CSV file without committing (dry run)."""
        parser = IBKRParser()
        parsed = parser.parse(file_content)

        result = PreviewResult()
        result.errors = parsed.errors.copy()

        # Build FX rate lookup from forex trades
        self._build_fx_rates(parsed)

        # Build ISIN to symbol mapping from dividends
        self._build_isin_mapping(parsed)

        # Store symbol info for asset type lookup
        self._symbol_info = parsed.symbol_info

        # Load existing assets into cache
        self._load_asset_cache()

        row_number = 0

        # Preview trades
        for trade in parsed.trades:
            row_number += 1
            result.total_rows += 1

            # Check if asset exists
            asset_exists = trade.symbol.upper() in self._asset_cache

            # Get ISIN from dividend data if available
            isin = None
            for div in parsed.dividends:
                if div.symbol == trade.symbol and div.isin:
                    isin = div.isin
                    break

            if not asset_exists and trade.symbol not in result.new_assets:
                result.new_assets.append(trade.symbol)

            tx_type = "BUY" if trade.quantity > 0 else "SELL"
            fx_rate = self._get_fx_rate(trade.execution_date, trade.currency)

            # Calculate amount with option premium adjustment
            amount = abs(trade.proceeds)
            notes = f"Code: {trade.code}"
            if trade.option_premium != 0:
                amount = amount + trade.option_premium
                premium_str = f"+${trade.option_premium:.2f}" if trade.option_premium > 0 else f"-${abs(trade.option_premium):.2f}"
                notes = f"Code: {trade.code} (option premium: {premium_str})"

            result.items.append(
                PreviewItem(
                    row_number=row_number,
                    transaction_type=tx_type,
                    execution_date=trade.execution_date,
                    symbol=trade.symbol,
                    quantity=abs(trade.quantity),
                    price=trade.price,
                    amount=amount,
                    currency=trade.currency,
                    fees=trade.commission,
                    taxes=Decimal("0"),
                    fx_rate=fx_rate,
                    notes=notes,
                    asset_exists=asset_exists,
                    isin=isin,
                )
            )

        # Preview dividends
        for div in parsed.dividends:
            row_number += 1
            result.total_rows += 1

            asset_exists = div.symbol.upper() in self._asset_cache
            if not asset_exists and div.symbol not in result.new_assets:
                result.new_assets.append(div.symbol)

            fx_rate = self._get_fx_rate(div.execution_date, div.currency)

            result.items.append(
                PreviewItem(
                    row_number=row_number,
                    transaction_type="DIVIDEND",
                    execution_date=div.execution_date,
                    symbol=div.symbol,
                    quantity=None,
                    price=div.per_share,
                    amount=div.amount,
                    currency=div.currency,
                    fees=Decimal("0"),
                    taxes=div.withholding_tax,
                    fx_rate=fx_rate,
                    notes=None,
                    asset_exists=asset_exists,
                    isin=div.isin,
                )
            )

        # Preview cash movements
        for movement in parsed.cash_movements:
            row_number += 1
            result.total_rows += 1

            fx_rate = self._get_fx_rate(movement.execution_date, movement.currency)

            result.items.append(
                PreviewItem(
                    row_number=row_number,
                    transaction_type=movement.movement_type,
                    execution_date=movement.execution_date,
                    symbol=None,
                    quantity=None,
                    price=None,
                    amount=movement.amount,
                    currency=movement.currency,
                    fees=Decimal("0"),
                    taxes=Decimal("0"),
                    fx_rate=fx_rate,
                    notes=movement.description,
                    asset_exists=True,  # N/A for cash
                )
            )

        # Preview interest
        for interest in parsed.interest:
            row_number += 1
            result.total_rows += 1

            fx_rate = self._get_fx_rate(interest.execution_date, interest.currency)

            result.items.append(
                PreviewItem(
                    row_number=row_number,
                    transaction_type="INTEREST",
                    execution_date=interest.execution_date,
                    symbol=None,
                    quantity=None,
                    price=None,
                    amount=interest.amount,
                    currency=interest.currency,
                    fees=Decimal("0"),
                    taxes=Decimal("0"),
                    fx_rate=fx_rate,
                    notes=interest.description,
                    asset_exists=True,  # N/A for interest
                )
            )

        # Preview option premiums
        for premium in parsed.option_premiums:
            row_number += 1
            result.total_rows += 1

            fx_rate = self._get_fx_rate(premium.execution_date, premium.currency)

            # Format notes with option details
            notes = f"{premium.action}: {premium.symbol}"

            result.items.append(
                PreviewItem(
                    row_number=row_number,
                    transaction_type="OPTION_PREMIUM",
                    execution_date=premium.execution_date,
                    symbol=premium.underlying,
                    quantity=None,
                    price=None,
                    amount=premium.amount,
                    currency=premium.currency,
                    fees=premium.commission,
                    taxes=Decimal("0"),
                    fx_rate=fx_rate,
                    notes=notes,
                    asset_exists=True,  # N/A for option premium
                )
            )

        # Preview forex trades (currency conversions)
        for fx_trade in parsed.forex_trades:
            row_number += 1
            result.total_rows += 1

            notes = f"{fx_trade.from_currency} → {fx_trade.to_currency} @{fx_trade.rate}"

            result.items.append(
                PreviewItem(
                    row_number=row_number,
                    transaction_type="FOREX",
                    execution_date=fx_trade.execution_date,
                    symbol=None,
                    quantity=fx_trade.from_amount,
                    price=fx_trade.rate,
                    amount=fx_trade.to_amount,
                    currency=fx_trade.to_currency,
                    fees=fx_trade.commission,
                    taxes=Decimal("0"),
                    fx_rate=fx_trade.rate,
                    notes=notes,
                    asset_exists=True,  # N/A for forex
                )
            )

        # Add verification data from the report
        result.open_positions = parsed.open_positions
        result.cash_summary = parsed.cash_summary

        return result

    def _build_fx_rates(self, parsed: IBKRParseResult) -> None:
        """Build date-to-FX-rate mapping from forex trades."""
        for fx in parsed.forex_rates:
            # Store the rate (EUR/USD)
            # If we already have a rate for this date, prefer the latest
            self._fx_rates[fx.execution_date] = fx.rate

    def _build_isin_mapping(self, parsed: IBKRParseResult) -> None:
        """Build ISIN to symbol mapping from dividends."""
        for div in parsed.dividends:
            if div.isin and div.symbol:
                self._isin_to_symbol[div.isin] = div.symbol

    def _get_fx_rate(self, tx_date: date, currency: str) -> Decimal | None:
        """
        Get EUR FX rate for a given date and currency.

        Tries multiple sources in order:
        1. Exact date from IBKR forex trades
        2. Nearest date from IBKR forex trades
        3. ECB historical rates (fallback for multi-currency accounts)
        """
        if currency == "EUR":
            return Decimal("1")

        if currency == "USD":
            # Try exact date from IBKR data
            if tx_date in self._fx_rates:
                return self._fx_rates[tx_date]

            # Find nearest previous date from IBKR data
            earlier_dates = [d for d in self._fx_rates.keys() if d <= tx_date]
            if earlier_dates:
                nearest = max(earlier_dates)
                return self._fx_rates[nearest]

            # Find nearest future date from IBKR data as fallback
            later_dates = [d for d in self._fx_rates.keys() if d > tx_date]
            if later_dates:
                nearest = min(later_dates)
                return self._fx_rates[nearest]

            # No IBKR forex data available - fetch from ECB
            # This handles multi-currency accounts where USD stays as USD
            ecb_rate = get_ecb_rate(tx_date)
            if ecb_rate:
                # Cache it for future lookups in this import session
                self._fx_rates[tx_date] = ecb_rate
                return ecb_rate

        return None

    def _get_asset_type(self, symbol: str) -> str:
        """Get asset type from symbol info, defaulting to STOCK."""
        if symbol in self._symbol_info:
            info = self._symbol_info[symbol]
            # Map IBKR types to our types
            if info.asset_type == "ETF":
                return "ETF"
            elif info.asset_type == "COMMON":
                return "STOCK"
        return "STOCK"

    def _load_asset_cache(self) -> None:
        """Load all existing assets into cache."""
        assets = self.db.query(Asset).all()
        for asset in assets:
            self._asset_cache[asset.symbol.upper()] = asset
            if asset.isin:
                self._asset_cache[asset.isin] = asset

    def _get_or_create_asset(
        self,
        symbol: str,
        isin: str | None = None,
        asset_type: str = "STOCK",
        currency: str = "USD",
    ) -> Asset:
        """Get existing asset or create new one."""
        cache_key = symbol.upper()

        # Check cache by symbol
        if cache_key in self._asset_cache:
            asset = self._asset_cache[cache_key]
            # Update ISIN if we have it and asset doesn't
            if isin and not asset.isin:
                asset.isin = isin
                self.db.flush()
            # Update name if we have symbol_info and asset name equals symbol
            if cache_key in self._symbol_info and asset.name == asset.symbol:
                asset.name = self._symbol_info[cache_key].name
                self.db.flush()
            return asset

        # Check cache by ISIN
        if isin and isin in self._asset_cache:
            return self._asset_cache[isin]

        # Query database
        query = self.db.query(Asset).filter(Asset.symbol == symbol.upper())
        if isin:
            query = self.db.query(Asset).filter(
                or_(Asset.symbol == symbol.upper(), Asset.isin == isin)
            )
        asset = query.first()

        if asset:
            self._asset_cache[cache_key] = asset
            if isin:
                self._asset_cache[isin] = asset
            # Update name if we have symbol_info and asset name equals symbol
            if cache_key in self._symbol_info and asset.name == asset.symbol:
                asset.name = self._symbol_info[cache_key].name
                self.db.flush()
            return asset

        # Get name from symbol_info if available, otherwise use symbol
        name = symbol.upper()
        if cache_key in self._symbol_info:
            name = self._symbol_info[cache_key].name

        # Create new asset
        asset = Asset(
            symbol=symbol.upper(),
            name=name,
            asset_type=asset_type,
            currency=currency,
            isin=isin,
        )
        self.db.add(asset)
        self.db.flush()

        self._asset_cache[cache_key] = asset
        if isin:
            self._asset_cache[isin] = asset

        return asset

    def _create_transaction(self, **kwargs) -> Transaction:
        """Create a transaction with common fields."""
        tx = Transaction(portfolio_id=self.portfolio_id, **kwargs)
        self.db.add(tx)
        self.db.flush()
        return tx

    def _process_trades(
        self, parsed: IBKRParseResult, result: ImportResult
    ) -> None:
        """Process parsed trades into transactions."""
        for trade in parsed.trades:
            self._row_number += 1
            result.total_rows += 1

            try:
                # Determine asset type from symbol info (ETF vs STOCK)
                asset_type = self._get_asset_type(trade.symbol)

                # Get ISIN from dividend data if available
                isin = self._isin_to_symbol.get(trade.symbol)
                # Actually we want symbol -> isin, let's fix this
                isin = None
                for div in parsed.dividends:
                    if div.symbol == trade.symbol and div.isin:
                        isin = div.isin
                        break

                asset = self._get_or_create_asset(
                    symbol=trade.symbol,
                    isin=isin,
                    asset_type=asset_type,
                    currency=trade.currency,
                )

                # Track if asset was created
                if asset.symbol not in [a for a in result.created_assets]:
                    if self._is_new_asset(asset):
                        result.created_assets.append(asset.symbol)

                # Determine transaction type
                # Positive quantity = BUY, negative = SELL
                if trade.quantity > 0:
                    tx_type = "BUY"
                else:
                    tx_type = "SELL"

                quantity = abs(trade.quantity)
                amount = abs(trade.proceeds)

                # Adjust amount for option premium (exercise/assignment)
                # option_premium > 0 means we paid (increases cost basis)
                # option_premium < 0 means we received (decreases cost basis)
                notes = f"IBKR import - Code: {trade.code}"
                if trade.option_premium != 0:
                    amount = amount + trade.option_premium
                    premium_str = f"+${trade.option_premium:.2f}" if trade.option_premium > 0 else f"-${abs(trade.option_premium):.2f}"
                    notes = f"IBKR import - Code: {trade.code} (option premium: {premium_str})"

                fx_rate = self._get_fx_rate(trade.execution_date, trade.currency)

                tx = self._create_transaction(
                    type=tx_type,
                    asset_id=asset.id,
                    execution_date=trade.execution_date,
                    quantity=quantity,
                    price=trade.price,
                    amount=amount,
                    currency=trade.currency,
                    fees=trade.commission,
                    taxes=Decimal("0"),
                    fx_rate=fx_rate,
                    notes=notes,
                )

                result.success_count += 1
                result.created_transaction_ids.append(tx.id)
                result.items.append(
                    ImportResultItem(
                        row_number=self._row_number,
                        status="success",
                        transaction_type=tx_type,
                        symbol=trade.symbol,
                        amount=amount,
                    )
                )

            except Exception as e:
                result.error_count += 1
                result.items.append(
                    ImportResultItem(
                        row_number=self._row_number,
                        status="error",
                        transaction_type="TRADE",
                        symbol=trade.symbol,
                        amount=abs(trade.proceeds),
                        error_message=str(e),
                    )
                )

    def _process_dividends(
        self, parsed: IBKRParseResult, result: ImportResult
    ) -> None:
        """Process parsed dividends into transactions."""
        for div in parsed.dividends:
            self._row_number += 1
            result.total_rows += 1

            try:
                asset = self._get_or_create_asset(
                    symbol=div.symbol,
                    isin=div.isin,
                    asset_type=self._get_asset_type(div.symbol),
                    currency=div.currency,
                )

                if asset.symbol not in [a for a in result.created_assets]:
                    if self._is_new_asset(asset):
                        result.created_assets.append(asset.symbol)

                fx_rate = self._get_fx_rate(div.execution_date, div.currency)

                tx = self._create_transaction(
                    type="DIVIDEND",
                    asset_id=asset.id,
                    execution_date=div.execution_date,
                    quantity=None,
                    price=div.per_share,
                    amount=div.amount,
                    currency=div.currency,
                    fees=Decimal("0"),
                    taxes=div.withholding_tax,  # Merged withholding tax
                    fx_rate=fx_rate,
                    notes="IBKR import",
                )

                result.success_count += 1
                result.created_transaction_ids.append(tx.id)
                result.items.append(
                    ImportResultItem(
                        row_number=self._row_number,
                        status="success",
                        transaction_type="DIVIDEND",
                        symbol=div.symbol,
                        amount=div.amount,
                    )
                )

            except Exception as e:
                result.error_count += 1
                result.items.append(
                    ImportResultItem(
                        row_number=self._row_number,
                        status="error",
                        transaction_type="DIVIDEND",
                        symbol=div.symbol,
                        amount=div.amount,
                        error_message=str(e),
                    )
                )

    def _process_cash_movements(
        self, parsed: IBKRParseResult, result: ImportResult
    ) -> None:
        """Process deposits and withdrawals."""
        for movement in parsed.cash_movements:
            self._row_number += 1
            result.total_rows += 1

            try:
                fx_rate = self._get_fx_rate(
                    movement.execution_date, movement.currency
                )

                tx = self._create_transaction(
                    type=movement.movement_type,
                    asset_id=None,
                    execution_date=movement.execution_date,
                    quantity=None,
                    price=None,
                    amount=movement.amount,
                    currency=movement.currency,
                    fees=Decimal("0"),
                    taxes=Decimal("0"),
                    fx_rate=fx_rate,
                    notes=f"IBKR import - {movement.description}",
                )

                result.success_count += 1
                result.created_transaction_ids.append(tx.id)
                result.items.append(
                    ImportResultItem(
                        row_number=self._row_number,
                        status="success",
                        transaction_type=movement.movement_type,
                        symbol=None,
                        amount=movement.amount,
                    )
                )

            except Exception as e:
                result.error_count += 1
                result.items.append(
                    ImportResultItem(
                        row_number=self._row_number,
                        status="error",
                        transaction_type=movement.movement_type,
                        symbol=None,
                        amount=movement.amount,
                        error_message=str(e),
                    )
                )

    def _process_interest(
        self, parsed: IBKRParseResult, result: ImportResult
    ) -> None:
        """Process interest payments."""
        for interest in parsed.interest:
            self._row_number += 1
            result.total_rows += 1

            try:
                fx_rate = self._get_fx_rate(
                    interest.execution_date, interest.currency
                )

                tx = self._create_transaction(
                    type="INTEREST",
                    asset_id=None,
                    execution_date=interest.execution_date,
                    quantity=None,
                    price=None,
                    amount=interest.amount,
                    currency=interest.currency,
                    fees=Decimal("0"),
                    taxes=Decimal("0"),
                    fx_rate=fx_rate,
                    notes=f"IBKR import - {interest.description}",
                )

                result.success_count += 1
                result.created_transaction_ids.append(tx.id)
                result.items.append(
                    ImportResultItem(
                        row_number=self._row_number,
                        status="success",
                        transaction_type="INTEREST",
                        symbol=None,
                        amount=interest.amount,
                    )
                )

            except Exception as e:
                result.error_count += 1
                result.items.append(
                    ImportResultItem(
                        row_number=self._row_number,
                        status="error",
                        transaction_type="INTEREST",
                        symbol=None,
                        amount=interest.amount,
                        error_message=str(e),
                    )
                )

    def _process_option_premiums(
        self, parsed: IBKRParseResult, result: ImportResult
    ) -> None:
        """Process option premiums (received or paid)."""
        for premium in parsed.option_premiums:
            self._row_number += 1
            result.total_rows += 1

            try:
                fx_rate = self._get_fx_rate(
                    premium.execution_date, premium.currency
                )

                # Format notes with option details
                notes = f"IBKR import - {premium.action}: {premium.symbol}"

                tx = self._create_transaction(
                    type="OPTION_PREMIUM",
                    asset_id=None,
                    execution_date=premium.execution_date,
                    quantity=None,
                    price=None,
                    amount=premium.amount,
                    currency=premium.currency,
                    fees=premium.commission,
                    taxes=Decimal("0"),
                    fx_rate=fx_rate,
                    notes=notes,
                )

                result.success_count += 1
                result.created_transaction_ids.append(tx.id)
                result.items.append(
                    ImportResultItem(
                        row_number=self._row_number,
                        status="success",
                        transaction_type="OPTION_PREMIUM",
                        symbol=premium.underlying,
                        amount=premium.amount,
                    )
                )

            except Exception as e:
                result.error_count += 1
                result.items.append(
                    ImportResultItem(
                        row_number=self._row_number,
                        status="error",
                        transaction_type="OPTION_PREMIUM",
                        symbol=premium.underlying,
                        amount=premium.amount,
                        error_message=str(e),
                    )
                )

    def _process_forex_trades(
        self, parsed: IBKRParseResult, result: ImportResult
    ) -> None:
        """Process forex trades (currency conversions).

        Creates two transactions per forex trade:
        1. Outflow in from_currency (negative amount)
        2. Inflow in to_currency (positive amount)
        """
        for fx_trade in parsed.forex_trades:
            self._row_number += 1
            result.total_rows += 1

            try:
                notes = f"IBKR import - {fx_trade.from_currency} → {fx_trade.to_currency} @{fx_trade.rate}"

                # Create outflow transaction (money leaving from_currency)
                tx_out = self._create_transaction(
                    type="FOREX",
                    asset_id=None,
                    execution_date=fx_trade.execution_date,
                    quantity=None,
                    price=fx_trade.rate,
                    amount=-fx_trade.from_amount,  # Negative = outflow
                    currency=fx_trade.from_currency,
                    fees=fx_trade.commission,
                    taxes=Decimal("0"),
                    fx_rate=fx_trade.rate,
                    notes=notes,
                )

                # Create inflow transaction (money arriving in to_currency)
                tx_in = self._create_transaction(
                    type="FOREX",
                    asset_id=None,
                    execution_date=fx_trade.execution_date,
                    quantity=None,
                    price=fx_trade.rate,
                    amount=fx_trade.to_amount,  # Positive = inflow
                    currency=fx_trade.to_currency,
                    fees=Decimal("0"),  # Commission already on outflow
                    taxes=Decimal("0"),
                    fx_rate=fx_trade.rate,
                    notes=notes,
                )

                result.success_count += 2
                result.created_transaction_ids.extend([tx_out.id, tx_in.id])
                result.items.append(
                    ImportResultItem(
                        row_number=self._row_number,
                        status="success",
                        transaction_type="FOREX",
                        symbol=f"{fx_trade.from_currency}→{fx_trade.to_currency}",
                        amount=fx_trade.from_amount,
                    )
                )

            except Exception as e:
                result.error_count += 1
                result.items.append(
                    ImportResultItem(
                        row_number=self._row_number,
                        status="error",
                        transaction_type="FOREX",
                        symbol=f"{fx_trade.from_currency}→{fx_trade.to_currency}",
                        amount=fx_trade.from_amount,
                        error_message=str(e),
                    )
                )

    def _is_new_asset(self, asset: Asset) -> bool:
        """Check if asset was created in this import session."""
        # Check if asset has any transactions before this import
        existing_tx = (
            self.db.query(Transaction)
            .filter(
                Transaction.asset_id == asset.id,
                Transaction.portfolio_id != self.portfolio_id,
            )
            .first()
        )
        return existing_tx is None
