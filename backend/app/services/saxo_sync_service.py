"""Service for syncing transactions from Saxo Bank API."""

from dataclasses import dataclass, field
from datetime import date, datetime
from decimal import Decimal
from typing import Any

from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.models import Asset, Transaction, Portfolio, BrokerConnection, PortfolioBrokerLink
from app.services.saxo_api_service import SaxoApiService, SaxoApiError


# Mapping from Saxo asset types to our asset types
SAXO_ASSET_TYPE_MAP = {
    "Stock": "STOCK",
    "StockIndex": "STOCK",
    "Etf": "ETF",
    "EtfIndex": "ETF",
    "Bond": "BOND",
    "MutualFund": "FUND",
    "CfdOnStock": "STOCK",
    "CfdOnIndex": "ETF",
    "CfdOnEtf": "ETF",
    "FxSpot": "OTHER",
    "FxForwards": "OTHER",
    "FxVanillaOption": "OPTION",
    "StockOption": "OPTION",
    "StockIndexOption": "OPTION",
}


@dataclass
class SyncResult:
    """Result of a sync operation."""

    synced_count: int = 0
    skipped_count: int = 0
    error_count: int = 0
    errors: list[str] = field(default_factory=list)


class SaxoSyncService:
    """Service for syncing transactions from Saxo Bank API."""

    def __init__(self, db: Session, api: SaxoApiService):
        self.db = db
        self.api = api
        self._asset_cache: dict[str, Asset] = {}
        self._instrument_cache: dict[tuple[int, str], dict] = {}

    async def sync_portfolio(
        self,
        portfolio: Portfolio,
        link: PortfolioBrokerLink,
        from_date: date | None = None,
    ) -> SyncResult:
        """
        Sync transactions from Saxo API to a portfolio.

        Args:
            portfolio: Portfolio to sync to
            link: PortfolioBrokerLink with broker_account_id (account key)
            from_date: Optional start date for incremental sync

        Returns:
            SyncResult with counts and errors
        """
        result = SyncResult()
        account_key = link.broker_account_id

        if not account_key:
            result.errors.append("No broker account ID linked to portfolio")
            result.error_count += 1
            return result

        # Load existing assets into cache
        self._load_asset_cache()

        # Fetch and process trades
        await self._sync_trades(account_key, portfolio.id, from_date, result)

        # Fetch and process cash transfers (deposits/withdrawals)
        await self._sync_cash_transfers(account_key, portfolio.id, from_date, result)

        # Fetch and process corporate actions (dividends)
        await self._sync_corporate_actions(account_key, portfolio.id, from_date, result)

        # Update last_sync_at
        link.last_sync_at = datetime.utcnow()
        self.db.commit()

        return result

    async def _sync_trades(
        self,
        account_key: str,
        portfolio_id: int,
        from_date: date | None,
        result: SyncResult,
    ) -> None:
        """Fetch and sync trades from Saxo API."""
        try:
            trades_data = await self.api.get_trade_history(account_key, from_date)
            trades = trades_data.get("Data", [])
        except SaxoApiError as e:
            result.errors.append(f"Failed to fetch trades: {e.message}")
            result.error_count += 1
            return

        # Also fetch bookings to get fees
        fee_map: dict[str, Decimal] = {}
        try:
            bookings_data = await self.api.get_bookings(account_key, from_date)
            bookings = bookings_data.get("Data", [])
            # Build fee map by RelatedTradeId
            for b in bookings:
                trade_id = b.get("RelatedTradeId")
                bk_type = b.get("BkAmountType", "")
                if trade_id and bk_type in ("Commission", "French Financial Transaction Tax"):
                    amount = Decimal(str(abs(b.get("Amount", 0))))
                    fee_map[trade_id] = fee_map.get(trade_id, Decimal("0")) + amount
        except SaxoApiError:
            pass  # Continue without fees if bookings fail

        for trade in trades:
            try:
                await self._process_trade(trade, portfolio_id, result, fee_map)
            except Exception as e:
                result.errors.append(f"Error processing trade: {str(e)}")
                result.error_count += 1

    async def _process_trade(
        self,
        trade: dict[str, Any],
        portfolio_id: int,
        result: SyncResult,
        fee_map: dict[str, Decimal] | None = None,
    ) -> None:
        """Process a single trade from Saxo API."""
        # Extract trade data
        execution_date_str = trade.get("ExecutionTime", trade.get("TradeDate", ""))
        if not execution_date_str:
            result.errors.append("Trade missing execution date")
            result.error_count += 1
            return

        # Parse date
        execution_date = self._parse_date(execution_date_str)

        amount = Decimal(str(trade.get("TradedValue", trade.get("Amount", 0))))
        quantity = Decimal(str(trade.get("Amount", trade.get("Quantity", 0))))
        price = Decimal(str(trade.get("Price", trade.get("TradedPrice", 0))))
        currency = trade.get("Currency", "EUR")
        uic = trade.get("Uic")
        asset_type = trade.get("AssetType", "Stock")

        # Get instrument details for symbol
        symbol = trade.get("DisplayAndFormat", {}).get("Symbol", "")
        instrument_name = trade.get("DisplayAndFormat", {}).get("Description", "")

        if not symbol and uic:
            # Fetch instrument details to get symbol
            try:
                instrument = await self._get_instrument_details(uic, asset_type)
                symbol = instrument.get("Symbol", f"UIC_{uic}")
                instrument_name = instrument.get("Description", "")
            except SaxoApiError:
                symbol = f"UIC_{uic}"

        if not symbol:
            result.errors.append(f"Trade missing symbol, UIC: {uic}")
            result.error_count += 1
            return

        # Check for duplicate
        if self._is_duplicate_trade(portfolio_id, execution_date, symbol, quantity, price):
            result.skipped_count += 1
            return

        # Get or create asset
        mapped_type = SAXO_ASSET_TYPE_MAP.get(asset_type, "STOCK")
        asset = self._get_or_create_asset(
            symbol=symbol,
            asset_type=mapped_type,
            currency=currency,
            asset_name=instrument_name,
        )

        # Determine transaction type (BUY vs SELL)
        buy_sell = trade.get("BuySell", "")
        if buy_sell == "Buy" or quantity > 0:
            tx_type = "BUY"
        else:
            tx_type = "SELL"

        # Look up fees from fee_map using trade ID
        trade_id = str(trade.get("TradeId", ""))
        fees = Decimal("0")
        if fee_map and trade_id in fee_map:
            fees = fee_map[trade_id]

        # Create transaction
        tx = Transaction(
            portfolio_id=portfolio_id,
            type=tx_type,
            asset_id=asset.id,
            execution_date=execution_date,
            quantity=abs(quantity),
            price=price,
            amount=abs(amount),
            currency=currency,
            fees=fees,
            taxes=Decimal("0"),
            fx_rate=Decimal(str(trade.get("ExchangeRate", 1))) if trade.get("ExchangeRate") else None,
            notes="Saxo API sync",
        )
        self.db.add(tx)
        self.db.flush()
        result.synced_count += 1

    async def _sync_cash_transfers(
        self,
        account_key: str,
        portfolio_id: int,
        from_date: date | None,
        result: SyncResult,
    ) -> None:
        """Fetch and sync cash transfers (deposits/withdrawals) from bookings."""
        try:
            bookings_data = await self.api.get_bookings(account_key, from_date)
            bookings = bookings_data.get("Data", [])
        except SaxoApiError as e:
            result.errors.append(f"Failed to fetch bookings: {e.message}")
            result.error_count += 1
            return

        for booking in bookings:
            try:
                self._process_booking(booking, portfolio_id, result)
            except Exception as e:
                result.errors.append(f"Error processing booking: {str(e)}")
                result.error_count += 1

        # Also process dividends from bookings (they have AssetType=Stock but BkAmountType indicates dividend)
        for booking in bookings:
            try:
                self._process_dividend_booking(booking, portfolio_id, result)
            except Exception as e:
                result.errors.append(f"Error processing dividend booking: {str(e)}")
                result.error_count += 1

        # Process standalone fees (fees not attached to specific trades)
        for booking in bookings:
            try:
                self._process_fee_booking(booking, portfolio_id, result)
            except Exception as e:
                result.errors.append(f"Error processing fee booking: {str(e)}")
                result.error_count += 1

    def _process_booking(
        self,
        booking: dict[str, Any],
        portfolio_id: int,
        result: SyncResult,
    ) -> None:
        """Process a single booking entry for deposits/withdrawals."""
        # Check instrument symbol to identify cash movements
        # CASHDEPWI = Deposits (Wire)
        # CASHINTR = Cash inter-account transfer
        # CASHWITH = Withdrawals
        # Skip stock/ETF symbols (handled by _sync_trades)
        instrument_symbol = booking.get("InstrumentSymbol", "")
        asset_type = booking.get("AssetType", "")

        # Only process cash-type bookings
        if asset_type != "Cash":
            return

        # Filter for deposit/withdrawal/transfer symbols
        cash_symbols = {
            "CASHDEPWI": "DEPOSIT",      # Deposits (Wire) from external accounts
            "CASHDEPINSTF": "DEPOSIT",   # Instant fund deposit
            "CASHDEPSN": "DEPOSIT",      # SEPA deposit
            "CASHINTR": None,            # Cash inter-account transfer (check amount sign)
            "CASHWITH": "WITHDRAWAL",    # Withdrawals (Wire)
            "CASHWITHSN": "WITHDRAWAL",  # SEPA withdrawal
        }

        # If not a known cash symbol, skip
        if instrument_symbol not in cash_symbols:
            return

        execution_date_str = booking.get("ValueDate", booking.get("Date", ""))
        if not execution_date_str:
            return

        execution_date = self._parse_date(execution_date_str)
        amount = Decimal(str(booking.get("Amount", 0)))
        currency = booking.get("Currency", "EUR")
        description = booking.get("InstrumentDescription", instrument_symbol)

        # Determine transaction type
        tx_type = cash_symbols.get(instrument_symbol)
        if tx_type is None:
            # Infer from amount: positive = deposit, negative = withdrawal
            if amount >= 0:
                tx_type = "DEPOSIT"
            else:
                tx_type = "WITHDRAWAL"
                amount = abs(amount)
        elif tx_type == "WITHDRAWAL":
            amount = abs(amount)

        # Check for duplicate
        if self._is_duplicate_cash_movement(portfolio_id, execution_date, tx_type, amount):
            result.skipped_count += 1
            return

        tx = Transaction(
            portfolio_id=portfolio_id,
            type=tx_type,
            asset_id=None,
            execution_date=execution_date,
            quantity=None,
            price=None,
            amount=amount,
            currency=currency,
            fees=Decimal("0"),
            taxes=Decimal("0"),
            notes=f"Saxo API sync - {description}" if description else "Saxo API sync",
        )
        self.db.add(tx)
        self.db.flush()
        result.synced_count += 1

    def _process_dividend_booking(
        self,
        booking: dict[str, Any],
        portfolio_id: int,
        result: SyncResult,
    ) -> None:
        """Process a dividend from bookings data."""
        # Check if this is a dividend entry
        bk_amount_type = booking.get("BkAmountType", "")
        ca_event_name = booking.get("CaEventName", "")

        # Only process cash dividends (skip withholding tax entries - they're handled separately)
        if "Cash Dividend" not in bk_amount_type and "Cash Dividend" not in ca_event_name:
            return

        # Skip withholding tax entries (negative amounts related to dividends)
        if "Withholding Tax" in bk_amount_type:
            return

        execution_date_str = booking.get("ValueDate", booking.get("Date", ""))
        if not execution_date_str:
            return

        execution_date = self._parse_date(execution_date_str)
        amount = Decimal(str(booking.get("Amount", 0)))
        currency = booking.get("Currency", "EUR")
        symbol = booking.get("InstrumentSymbol", "")
        instrument_name = booking.get("InstrumentDescription", "")
        asset_type_str = booking.get("AssetType", "Stock")
        uic = booking.get("Uic")

        if amount <= 0:
            return  # Skip negative or zero amounts

        if not symbol:
            return

        # Get or create asset
        mapped_type = SAXO_ASSET_TYPE_MAP.get(asset_type_str, "STOCK")
        asset = self._get_or_create_asset(
            symbol=symbol,
            asset_type=mapped_type,
            currency=currency,
            asset_name=instrument_name,
        )

        # Check for duplicate dividend
        if self._is_duplicate_dividend(portfolio_id, execution_date, symbol, amount):
            result.skipped_count += 1
            return

        # Look for associated withholding tax in same batch
        # (same CaMasterRecordId, BkAmountType contains "Withholding Tax")
        withholding_tax = Decimal("0")
        ca_master_id = booking.get("CaMasterRecordId")
        # Note: We don't have access to other bookings here, so we'll rely on
        # the separate withholding tax entries being close by

        tx = Transaction(
            portfolio_id=portfolio_id,
            type="DIVIDEND",
            asset_id=asset.id,
            execution_date=execution_date,
            quantity=None,
            price=None,
            amount=amount,
            currency=currency,
            fees=Decimal("0"),
            taxes=withholding_tax,
            notes=f"Saxo API sync - {instrument_name}" if instrument_name else "Saxo API sync",
        )
        self.db.add(tx)
        self.db.flush()
        result.synced_count += 1

    def _process_fee_booking(
        self,
        booking: dict[str, Any],
        portfolio_id: int,
        result: SyncResult,
    ) -> None:
        """Process standalone fee bookings (not attached to trades)."""
        # Skip bookings that are already handled by other processors
        bk_amount_type = booking.get("BkAmountType", "")

        # Skip if this booking is related to a trade (handled in _sync_trades)
        if booking.get("RelatedTradeId"):
            return

        # Skip cash movements (deposits/withdrawals) - handled in _process_booking
        asset_type = booking.get("AssetType", "")
        if asset_type == "Cash":
            return

        # Skip dividends and withholding tax - handled in _process_dividend_booking
        if "Cash Dividend" in bk_amount_type or "Dividend" in bk_amount_type:
            return
        if "Withholding Tax" in bk_amount_type:
            return

        # Only process fee-type bookings with negative amounts
        # Common fee types: Fee, Interest (when negative), Custodial Fee, etc.
        amount = Decimal(str(booking.get("Amount", 0)))
        if amount >= 0:
            return  # Not a fee (positive amounts are rebates/credits)

        # Fee types to capture
        fee_types = {
            "Fee",
            "Commission",
            "Interest",
            "Custodial Fee",
            "Account Fee",
            "Platform Fee",
            "Currency Conversion Fee",
            "Booking Fee",
        }

        # Check if this looks like a fee
        is_fee = any(ft.lower() in bk_amount_type.lower() for ft in fee_types)
        if not is_fee:
            # Also check by negative amount with no clear category
            # Some brokers use generic "Booking" or similar
            if bk_amount_type not in ("", "Booking"):
                return  # Unknown type, skip

        execution_date_str = booking.get("ValueDate", booking.get("Date", ""))
        if not execution_date_str:
            return

        execution_date = self._parse_date(execution_date_str)
        currency = booking.get("Currency", "EUR")
        description = booking.get("InstrumentDescription", bk_amount_type)

        # Make amount positive for storage
        fee_amount = abs(amount)

        # Check for duplicate
        if self._is_duplicate_fee(portfolio_id, execution_date, fee_amount, description):
            result.skipped_count += 1
            return

        tx = Transaction(
            portfolio_id=portfolio_id,
            type="FEE",
            asset_id=None,
            execution_date=execution_date,
            quantity=None,
            price=None,
            amount=fee_amount,
            currency=currency,
            fees=Decimal("0"),
            taxes=Decimal("0"),
            notes=f"Saxo API sync - {description}" if description else "Saxo API sync",
        )
        self.db.add(tx)
        self.db.flush()
        result.synced_count += 1

    def _is_duplicate_fee(
        self,
        portfolio_id: int,
        execution_date: date,
        amount: Decimal,
        description: str,
    ) -> bool:
        """Check if a fee transaction already exists."""
        existing = (
            self.db.query(Transaction)
            .filter(
                Transaction.portfolio_id == portfolio_id,
                Transaction.execution_date == execution_date,
                Transaction.type == "FEE",
                Transaction.amount == amount,
            )
            .first()
        )
        return existing is not None

    async def _sync_corporate_actions(
        self,
        account_key: str,
        portfolio_id: int,
        from_date: date | None,
        result: SyncResult,
    ) -> None:
        """Fetch and sync corporate actions (dividends)."""
        try:
            actions_data = await self.api.get_corporate_actions(account_key, from_date)
            actions = actions_data.get("Data", [])
        except SaxoApiError as e:
            # Corporate actions endpoint may not be available, log but don't fail
            if e.status_code != 404:
                result.errors.append(f"Failed to fetch corporate actions: {e.message}")
            return

        for action in actions:
            try:
                await self._process_corporate_action(action, portfolio_id, result)
            except Exception as e:
                result.errors.append(f"Error processing corporate action: {str(e)}")
                result.error_count += 1

    async def _process_corporate_action(
        self,
        action: dict[str, Any],
        portfolio_id: int,
        result: SyncResult,
    ) -> None:
        """Process a single corporate action (dividend).

        If a dividend for the same date/symbol already exists (from bookings),
        update it with withholding tax info. Otherwise create a new transaction.
        """
        action_type = action.get("CorporateActionType", "")

        # Only process dividends
        if action_type not in ("Dividend", "DividendCash"):
            return

        execution_date_str = action.get("PaymentDate", action.get("ExDate", ""))
        if not execution_date_str:
            return

        execution_date = self._parse_date(execution_date_str)
        amount = Decimal(str(action.get("CashAmount", action.get("Amount", 0))))
        currency = action.get("Currency", "EUR")
        withholding_tax = Decimal(str(action.get("WithholdingTax", 0)))

        # Get instrument info
        uic = action.get("Uic")
        asset_type = action.get("AssetType", "Stock")
        symbol = ""
        instrument_name = ""

        if uic:
            try:
                instrument = await self._get_instrument_details(uic, asset_type)
                symbol = instrument.get("Symbol", f"UIC_{uic}")
                instrument_name = instrument.get("Description", "")
            except SaxoApiError:
                symbol = f"UIC_{uic}"

        if not symbol:
            return

        # Check if there's already a dividend for this date and symbol from bookings
        # If so, update it with tax info instead of creating a duplicate
        existing_dividend = self._find_existing_dividend(portfolio_id, execution_date, symbol)
        if existing_dividend:
            # Update existing dividend with withholding tax if it's missing
            if existing_dividend.taxes == Decimal("0") and withholding_tax > 0:
                existing_dividend.taxes = withholding_tax
                self.db.flush()
            result.skipped_count += 1
            return

        # Get or create asset
        mapped_type = SAXO_ASSET_TYPE_MAP.get(asset_type, "STOCK")
        asset = self._get_or_create_asset(
            symbol=symbol,
            asset_type=mapped_type,
            currency=currency,
            asset_name=instrument_name,
        )

        tx = Transaction(
            portfolio_id=portfolio_id,
            type="DIVIDEND",
            asset_id=asset.id,
            execution_date=execution_date,
            quantity=None,
            price=None,
            amount=amount,
            currency=currency,
            fees=Decimal("0"),
            taxes=withholding_tax,
            notes=f"Saxo API sync - {instrument_name}" if instrument_name else "Saxo API sync",
        )
        self.db.add(tx)
        self.db.flush()
        result.synced_count += 1

    async def _get_instrument_details(self, uic: int, asset_type: str) -> dict:
        """Get instrument details with caching."""
        cache_key = (uic, asset_type)
        if cache_key in self._instrument_cache:
            return self._instrument_cache[cache_key]

        details = await self.api.get_instrument_details(uic, asset_type)
        self._instrument_cache[cache_key] = details
        return details

    def _parse_date(self, date_str: str) -> date:
        """Parse date string from Saxo API."""
        # Try various formats
        for fmt in ("%Y-%m-%dT%H:%M:%S.%fZ", "%Y-%m-%dT%H:%M:%SZ", "%Y-%m-%d"):
            try:
                return datetime.strptime(date_str[:26], fmt).date()
            except ValueError:
                continue
        # Default to today if parsing fails
        return date.today()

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
        asset_type: str = "STOCK",
        currency: str = "EUR",
        asset_name: str | None = None,
        isin: str | None = None,
        exchange: str | None = None,
    ) -> Asset:
        """Get existing asset or create new one."""
        cache_key = symbol.upper()

        # Check cache by symbol
        if cache_key in self._asset_cache:
            return self._asset_cache[cache_key]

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
            return asset

        # Create new asset
        asset = Asset(
            symbol=symbol.upper(),
            name=asset_name if asset_name else symbol.upper(),
            asset_type=asset_type,
            currency=currency,
            isin=isin,
            exchange=exchange,
        )
        self.db.add(asset)
        self.db.flush()

        self._asset_cache[cache_key] = asset
        if isin:
            self._asset_cache[isin] = asset

        return asset

    def _is_duplicate_trade(
        self,
        portfolio_id: int,
        execution_date: date,
        symbol: str,
        quantity: Decimal,
        price: Decimal,
    ) -> bool:
        """Check if a trade already exists."""
        existing = (
            self.db.query(Transaction)
            .join(Asset)
            .filter(
                Transaction.portfolio_id == portfolio_id,
                Transaction.execution_date == execution_date,
                Asset.symbol == symbol.upper(),
                Transaction.quantity == abs(quantity),
                Transaction.price == price,
            )
            .first()
        )
        return existing is not None

    def _is_duplicate_cash_movement(
        self,
        portfolio_id: int,
        execution_date: date,
        tx_type: str,
        amount: Decimal,
    ) -> bool:
        """Check if a cash movement already exists."""
        existing = (
            self.db.query(Transaction)
            .filter(
                Transaction.portfolio_id == portfolio_id,
                Transaction.execution_date == execution_date,
                Transaction.type == tx_type,
                Transaction.amount == amount,
            )
            .first()
        )
        return existing is not None

    def _is_duplicate_dividend(
        self,
        portfolio_id: int,
        execution_date: date,
        symbol: str,
        amount: Decimal,
    ) -> bool:
        """Check if a dividend already exists (exact match including amount)."""
        existing = (
            self.db.query(Transaction)
            .join(Asset)
            .filter(
                Transaction.portfolio_id == portfolio_id,
                Transaction.execution_date == execution_date,
                Transaction.type == "DIVIDEND",
                Asset.symbol == symbol.upper(),
                Transaction.amount == amount,
            )
            .first()
        )
        return existing is not None

    def _find_existing_dividend(
        self,
        portfolio_id: int,
        execution_date: date,
        symbol: str,
    ) -> Transaction | None:
        """Find an existing dividend by date and symbol (ignoring amount).

        Used to check if we should update an existing dividend with tax info
        rather than creating a duplicate.
        """
        return (
            self.db.query(Transaction)
            .join(Asset)
            .filter(
                Transaction.portfolio_id == portfolio_id,
                Transaction.execution_date == execution_date,
                Transaction.type == "DIVIDEND",
                Asset.symbol == symbol.upper(),
            )
            .first()
        )
