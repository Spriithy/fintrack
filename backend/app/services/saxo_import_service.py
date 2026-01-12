"""Import service for processing Saxo Bank file imports."""

from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal
from typing import Literal

from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.models import Asset, Transaction, Portfolio
from app.utils.saxo_parser import (
    SaxoParser,
    SaxoParseResult,
    ParsedTrade,
    ParsedTransfer,
    ParsedDividend,
    ParsedCashMovement,
    ParsedFee,
)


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


class SaxoImportService:
    """Service for importing Saxo Bank activity reports."""

    def __init__(self, db: Session, portfolio_id: int, user_id: int):
        self.db = db
        self.portfolio_id = portfolio_id
        self.user_id = user_id
        self.portfolio = self._get_portfolio()
        self._asset_cache: dict[str, Asset] = {}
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
        """Import Saxo XLSX file into portfolio."""
        parser = SaxoParser()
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

        # Load existing assets into cache
        self._load_asset_cache()

        # Process each transaction type
        self._process_trades(parsed, result)
        self._process_transfers(parsed, result)
        self._process_dividends(parsed, result)
        self._process_cash_movements(parsed, result)
        self._process_fees(parsed, result)

        # Commit all changes
        self.db.commit()

        # Refresh transaction IDs
        for tx_id in result.created_transaction_ids:
            tx = self.db.query(Transaction).get(tx_id)
            if tx:
                self.db.refresh(tx)

        return result

    def preview_file(self, file_content: bytes) -> PreviewResult:
        """Preview Saxo XLSX file without committing (dry run)."""
        parser = SaxoParser()
        parsed = parser.parse(file_content)

        result = PreviewResult()
        result.errors = parsed.errors.copy()

        # Load existing assets into cache
        self._load_asset_cache()

        row_number = 0

        # Preview trades
        # Saxo settles trades in EUR (base currency), even for foreign assets
        for trade in parsed.trades:
            row_number += 1
            result.total_rows += 1

            # Check if asset exists
            asset_exists = trade.symbol.upper() in self._asset_cache

            if not asset_exists and trade.symbol not in result.new_assets:
                result.new_assets.append(trade.symbol)

            tx_type = "BUY" if trade.quantity > 0 else "SELL"
            # Use proceeds (EUR amount) - Saxo settles in EUR
            trade_amount = abs(trade.proceeds)

            # Build notes with FX info if applicable
            notes = f"Saxo import"
            if trade.fx_rate:
                notes += f" - Price: {trade.price} {trade.asset_currency}, FX: {trade.fx_rate}"
            if trade.realized_pnl != 0:
                notes += f" - Realized P/L: {trade.realized_pnl}"

            result.items.append(
                PreviewItem(
                    row_number=row_number,
                    transaction_type=tx_type,
                    execution_date=trade.execution_date,
                    symbol=trade.symbol,
                    quantity=abs(trade.quantity),
                    price=trade.price,  # Price in asset currency (SEK, USD, etc.)
                    amount=trade_amount,  # Trade value in EUR (without fees)
                    currency=trade.currency,  # EUR (base currency)
                    fees=trade.commission,  # Broker commission
                    taxes=Decimal("0"),
                    fx_rate=trade.fx_rate if trade.fx_rate else None,
                    notes=notes,
                    asset_exists=asset_exists,
                    isin=trade.isin,
                )
            )

        # Preview transfers
        for transfer in parsed.transfers:
            row_number += 1
            result.total_rows += 1

            asset_exists = transfer.symbol.upper() in self._asset_cache
            if not asset_exists and transfer.symbol not in result.new_assets:
                result.new_assets.append(transfer.symbol)

            total_basis = transfer.quantity * transfer.cost_basis_price

            result.items.append(
                PreviewItem(
                    row_number=row_number,
                    transaction_type="TRANSFER",
                    execution_date=transfer.execution_date,
                    symbol=transfer.symbol,
                    quantity=transfer.quantity,
                    price=transfer.cost_basis_price,
                    amount=total_basis,
                    currency=transfer.currency,
                    fees=Decimal("0"),
                    taxes=Decimal("0"),
                    fx_rate=Decimal("1"),
                    notes="Position transfer from another broker",
                    asset_exists=asset_exists,
                    isin=transfer.isin,
                )
            )

        # Preview dividends
        for div in parsed.dividends:
            row_number += 1
            result.total_rows += 1

            asset_exists = div.symbol.upper() in self._asset_cache
            if not asset_exists and div.symbol not in result.new_assets:
                result.new_assets.append(div.symbol)

            result.items.append(
                PreviewItem(
                    row_number=row_number,
                    transaction_type="DIVIDEND",
                    execution_date=div.execution_date,
                    symbol=div.symbol,
                    quantity=None,
                    price=None,
                    amount=div.amount,
                    currency=div.currency,
                    fees=Decimal("0"),
                    taxes=Decimal("0"),
                    fx_rate=Decimal("1"),
                    notes=f"Saxo import - {div.instrument_name}" if div.instrument_name else "Saxo import",
                    asset_exists=asset_exists,
                    isin=div.isin,
                )
            )

        # Preview cash movements
        for movement in parsed.cash_movements:
            row_number += 1
            result.total_rows += 1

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
                    fx_rate=Decimal("1"),
                    notes=f"Saxo import - {movement.description}",
                    asset_exists=True,  # N/A for cash
                )
            )

        # Preview fees
        for fee in parsed.fees:
            row_number += 1
            result.total_rows += 1

            result.items.append(
                PreviewItem(
                    row_number=row_number,
                    transaction_type="FEE",
                    execution_date=fee.execution_date,
                    symbol=None,
                    quantity=None,
                    price=None,
                    amount=fee.amount,
                    currency=fee.currency,
                    fees=Decimal("0"),
                    taxes=Decimal("0"),
                    fx_rate=Decimal("1"),
                    notes=f"Saxo import - {fee.description}",
                    asset_exists=True,  # N/A for fees
                )
            )

        return result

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
        currency: str = "EUR",
        asset_name: str | None = None,
        exchange: str | None = None,
    ) -> Asset:
        """Get existing asset or create new one."""
        cache_key = symbol.upper()

        # Check cache by symbol
        if cache_key in self._asset_cache:
            asset = self._asset_cache[cache_key]
            # Update fields if we have them and asset doesn't
            updated = False
            if isin and not asset.isin:
                asset.isin = isin
                updated = True
            if asset_name and (not asset.name or asset.name == asset.symbol):
                asset.name = asset_name
                updated = True
            if exchange and not asset.exchange:
                asset.exchange = exchange
                updated = True
            if updated:
                self.db.flush()
            return asset

        # Check cache by ISIN
        if isin and isin in self._asset_cache:
            asset = self._asset_cache[isin]
            # Update fields if we have them and asset doesn't
            updated = False
            if asset_name and (not asset.name or asset.name == asset.symbol):
                asset.name = asset_name
                updated = True
            if exchange and not asset.exchange:
                asset.exchange = exchange
                updated = True
            if updated:
                self.db.flush()
            return asset

        # Query database
        query = self.db.query(Asset).filter(Asset.symbol == symbol.upper())
        if isin:
            query = self.db.query(Asset).filter(or_(Asset.symbol == symbol.upper(), Asset.isin == isin))
        asset = query.first()

        if asset:
            # Update fields if we have them and asset doesn't
            updated = False
            if isin and not asset.isin:
                asset.isin = isin
                updated = True
            if asset_name and (not asset.name or asset.name == asset.symbol):
                asset.name = asset_name
                updated = True
            if exchange and not asset.exchange:
                asset.exchange = exchange
                updated = True
            if updated:
                self.db.flush()

            self._asset_cache[cache_key] = asset
            if isin:
                self._asset_cache[isin] = asset
            return asset

        # Map Saxo asset types to our types
        mapped_type = asset_type
        if asset_type == "MutualFund":
            mapped_type = "FUND"
        elif asset_type == "Etf":
            mapped_type = "ETF"
        else:
            mapped_type = "STOCK"

        # Create new asset
        asset = Asset(
            symbol=symbol.upper(),
            name=asset_name if asset_name else symbol.upper(),
            asset_type=mapped_type,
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

    def _create_transaction(self, **kwargs) -> Transaction:
        """Create a transaction with common fields."""
        tx = Transaction(portfolio_id=self.portfolio_id, **kwargs)
        self.db.add(tx)
        self.db.flush()
        return tx

    def _process_trades(self, parsed: SaxoParseResult, result: ImportResult) -> None:
        """Process parsed trades into transactions.

        Saxo handles foreign currency conversion internally - trades are always
        settled in the base currency (EUR). So we record transactions in EUR
        with fx_rate for reference. No FOREX transactions needed.
        """
        for trade in parsed.trades:
            self._row_number += 1
            result.total_rows += 1

            try:
                asset = self._get_or_create_asset(
                    symbol=trade.symbol,
                    isin=trade.isin,
                    asset_type=trade.asset_type,
                    currency=trade.asset_currency,  # Asset is denominated in its currency (SEK, USD, etc.)
                    asset_name=trade.asset_name,
                    exchange=trade.exchange,
                )

                # Track if asset was created
                if asset.symbol not in [a for a in result.created_assets]:
                    if self._is_new_asset(asset):
                        result.created_assets.append(asset.symbol)

                # Determine transaction type
                if trade.quantity > 0:
                    tx_type = "BUY"
                else:
                    tx_type = "SELL"

                quantity = abs(trade.quantity)
                # Use proceeds (EUR amount) - Saxo settles in EUR, not in asset currency
                trade_amount = abs(trade.proceeds)

                # Build notes
                notes = f"Saxo import"
                if trade.fx_rate:
                    notes += f" - Price: {trade.price} {trade.asset_currency}, FX: {trade.fx_rate}"
                if trade.fx_cost and trade.fx_cost != Decimal("0"):
                    notes += f", FX cost: {trade.fx_cost} EUR"
                if trade.realized_pnl != 0:
                    notes += f" - Realized P/L: {trade.realized_pnl}"

                # Transaction is in EUR (base currency) since Saxo settles in EUR
                # Amount is the trade value (without fees), fees tracked separately
                tx = self._create_transaction(
                    type=tx_type,
                    asset_id=asset.id,
                    execution_date=trade.execution_date,
                    quantity=quantity,
                    price=trade.price,  # Price in asset currency (SEK, USD, etc.)
                    amount=trade_amount,  # Trade value in EUR (without fees)
                    currency=trade.currency,  # EUR (base currency)
                    fees=trade.commission,  # Broker commission
                    taxes=Decimal("0"),
                    fx_rate=trade.fx_rate,  # FX rate used for conversion (for reference)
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
                        amount=trade_amount,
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

    def _process_transfers(self, parsed: SaxoParseResult, result: ImportResult) -> None:
        """Process parsed position transfers into transactions."""
        for transfer in parsed.transfers:
            self._row_number += 1
            result.total_rows += 1

            try:
                asset = self._get_or_create_asset(
                    symbol=transfer.symbol,
                    isin=transfer.isin,
                    asset_type=transfer.asset_type,
                    currency=transfer.asset_currency,  # Use asset's currency, not transaction currency
                    asset_name=transfer.asset_name,
                    exchange=transfer.exchange,
                )

                # Track if asset was created
                if asset.symbol not in [a for a in result.created_assets]:
                    if self._is_new_asset(asset):
                        result.created_assets.append(asset.symbol)

                # Calculate total cost basis
                total_basis = transfer.quantity * transfer.cost_basis_price

                tx = self._create_transaction(
                    type="TRANSFER",
                    asset_id=asset.id,
                    execution_date=transfer.execution_date,
                    quantity=transfer.quantity,
                    price=transfer.cost_basis_price,
                    amount=total_basis,
                    currency=transfer.currency,
                    fees=Decimal("0"),
                    taxes=Decimal("0"),
                    fx_rate=None,
                    notes="Saxo import - Position transfer from another broker",
                )

                result.success_count += 1
                result.created_transaction_ids.append(tx.id)
                result.items.append(
                    ImportResultItem(
                        row_number=self._row_number,
                        status="success",
                        transaction_type="TRANSFER",
                        symbol=transfer.symbol,
                        amount=total_basis,
                    )
                )

            except Exception as e:
                result.error_count += 1
                result.items.append(
                    ImportResultItem(
                        row_number=self._row_number,
                        status="error",
                        transaction_type="TRANSFER",
                        symbol=transfer.symbol,
                        amount=Decimal("0"),
                        error_message=str(e),
                    )
                )

    def _process_dividends(self, parsed: SaxoParseResult, result: ImportResult) -> None:
        """Process parsed dividends into transactions."""
        for div in parsed.dividends:
            self._row_number += 1
            result.total_rows += 1

            try:
                asset = self._get_or_create_asset(
                    symbol=div.symbol,
                    isin=div.isin,
                    asset_type="STOCK",
                    currency=div.currency,
                    asset_name=div.asset_name,
                    exchange=div.exchange,
                )

                if asset.symbol not in [a for a in result.created_assets]:
                    if self._is_new_asset(asset):
                        result.created_assets.append(asset.symbol)

                notes = "Saxo import"
                if div.instrument_name:
                    notes += f" - {div.instrument_name}"

                tx = self._create_transaction(
                    type="DIVIDEND",
                    asset_id=asset.id,
                    execution_date=div.execution_date,
                    quantity=None,
                    price=None,
                    amount=div.amount,
                    currency=div.currency,
                    fees=Decimal("0"),
                    taxes=Decimal("0"),
                    fx_rate=None,
                    notes=notes,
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

    def _process_cash_movements(self, parsed: SaxoParseResult, result: ImportResult) -> None:
        """Process deposits and withdrawals."""
        for movement in parsed.cash_movements:
            self._row_number += 1
            result.total_rows += 1

            try:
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
                    fx_rate=None,
                    notes=f"Saxo import - {movement.description}",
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

    def _process_fees(self, parsed: SaxoParseResult, result: ImportResult) -> None:
        """Process standalone fees."""
        for fee in parsed.fees:
            self._row_number += 1
            result.total_rows += 1

            try:
                tx = self._create_transaction(
                    type="FEE",
                    asset_id=None,
                    execution_date=fee.execution_date,
                    quantity=None,
                    price=None,
                    amount=fee.amount,
                    currency=fee.currency,
                    fees=Decimal("0"),
                    taxes=Decimal("0"),
                    fx_rate=None,
                    notes=f"Saxo import - {fee.description}",
                )

                result.success_count += 1
                result.created_transaction_ids.append(tx.id)
                result.items.append(
                    ImportResultItem(
                        row_number=self._row_number,
                        status="success",
                        transaction_type="FEE",
                        symbol=None,
                        amount=fee.amount,
                    )
                )

            except Exception as e:
                result.error_count += 1
                result.items.append(
                    ImportResultItem(
                        row_number=self._row_number,
                        status="error",
                        transaction_type="FEE",
                        symbol=None,
                        amount=fee.amount,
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
