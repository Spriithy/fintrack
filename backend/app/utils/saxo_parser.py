"""Saxo Bank Activity Report XLSX Parser."""

import re
from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal, InvalidOperation
from typing import Literal
import pandas as pd


@dataclass
class ParsedTrade:
    """Parsed stock/ETF/fund trade from Saxo."""
    symbol: str
    execution_date: date
    quantity: Decimal
    price: Decimal  # Price in instrument/asset currency
    proceeds: Decimal  # Total cash impact in base currency (EUR)
    commission: Decimal
    currency: str  # Base/portfolio currency (EUR)
    asset_currency: str  # Asset's currency (e.g., SEK, USD, EUR)
    asset_type: str  # Stock, Etf, MutualFund
    isin: str | None = None
    asset_name: str | None = None  # Full asset name (e.g., "Apple Inc")
    exchange: str | None = None  # Exchange (e.g., "NASDAQ", "EPA")
    realized_pnl: Decimal = field(default_factory=lambda: Decimal("0"))
    fx_rate: Decimal | None = None  # Exchange rate used (if asset currency differs from base)
    fx_cost: Decimal = field(default_factory=lambda: Decimal("0"))  # Currency conversion cost


@dataclass
class ParsedTransfer:
    """Parsed position transfer (incoming securities from another broker)."""
    symbol: str
    execution_date: date
    quantity: Decimal
    cost_basis_price: Decimal  # Price per share for cost basis in asset currency
    currency: str  # Base/portfolio currency (EUR)
    asset_currency: str  # Asset's currency
    asset_type: str  # Stock, Etf, MutualFund
    isin: str | None = None
    asset_name: str | None = None  # Full asset name
    exchange: str | None = None  # Exchange


@dataclass
class ParsedDividend:
    """Parsed dividend."""
    symbol: str
    isin: str | None
    execution_date: date
    amount: Decimal
    currency: str
    instrument_name: str | None = None
    asset_name: str | None = None  # Full asset name
    exchange: str | None = None  # Exchange


@dataclass
class ParsedCashMovement:
    """Parsed deposit/withdrawal."""
    execution_date: date
    amount: Decimal
    currency: str
    description: str
    movement_type: Literal["DEPOSIT", "WITHDRAWAL"]


@dataclass
class ParsedFee:
    """Parsed fee/commission."""
    execution_date: date
    amount: Decimal
    currency: str
    description: str


@dataclass
class SaxoParseResult:
    """Complete parsed result from Saxo XLSX."""
    trades: list[ParsedTrade] = field(default_factory=list)
    transfers: list[ParsedTransfer] = field(default_factory=list)
    dividends: list[ParsedDividend] = field(default_factory=list)
    cash_movements: list[ParsedCashMovement] = field(default_factory=list)
    fees: list[ParsedFee] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)
    base_currency: str = "EUR"


class SaxoParser:
    """Parser for Saxo Bank Activity Report XLSX files."""

    # Event patterns
    # "Acheter 3.6566 @ 136.74 EUR"
    BUY_PATTERN = re.compile(r"Acheter\s+([\d.]+)\s+@\s+([\d.]+)\s+(\w+)")
    # "Vendre -26 @ 19.40 EUR"
    SELL_PATTERN = re.compile(r"Vendre\s+(-?[\d.]+)\s+@\s+([\d.]+)\s+(\w+)")
    # "Transfert entrant 30 @ 178.86 EUR"
    TRANSFER_PATTERN = re.compile(r"Transfert entrant\s+([\d.]+)\s+@\s+([\d.]+)\s+(\w+)")

    # Pattern to extract exchange from instrument name
    # Matches patterns like "APPLE INC:XNAS" or "LVMH:XPAR"
    EXCHANGE_PATTERN = re.compile(r'^(.+?):([A-Z]{4})$')

    def parse(self, file_content: bytes) -> SaxoParseResult:
        """Parse Saxo XLSX file content."""
        result = SaxoParseResult()

        try:
            # Read Excel file
            df = pd.read_excel(pd.io.common.BytesIO(file_content), sheet_name='Transactions')
        except Exception as e:
            result.errors.append(f"Failed to read Excel file: {e}")
            return result

        # Process each row
        for idx, row in df.iterrows():
            try:
                self._process_row(row, result)
            except Exception as e:
                result.errors.append(f"Error processing row {idx}: {e}")

        return result

    def _process_row(self, row: pd.Series, result: SaxoParseResult) -> None:
        """Process a single transaction row."""
        transaction_type = self._get_str(row, 'Type de transaction')
        event = self._get_str(row, 'Événement')

        # Skip empty rows
        if not transaction_type or not event:
            return

        # Parse based on transaction type (use substring matching for robustness)
        if transaction_type == 'Opération':
            # Trade or position transfer
            self._parse_operation(row, event, result)
        elif transaction_type == 'Opération sur titres':
            # Corporate action (dividend, conversion, etc.)
            self._parse_corporate_action(row, event, result)
        elif 'Transfert' in transaction_type and 'esp' in transaction_type:
            # Cash transfer (deposit/withdrawal)
            # Handles both "Transfert d'espèces" and "Transfert d'espèces" (with Unicode apostrophe)
            self._parse_cash_transfer(row, event, result)
        elif 'Montant' in transaction_type and 'liquidit' in transaction_type:
            # Liquidity amount (fees, rebates, etc.)
            # Handles "Montant de liquidités" with various encodings
            self._parse_liquidity_amount(row, event, result)

    def _parse_operation(self, row: pd.Series, event: str, result: SaxoParseResult) -> None:
        """Parse 'Opération' (trade or position transfer)."""
        # Check for buy trade
        buy_match = self.BUY_PATTERN.match(event)
        if buy_match:
            self._parse_trade(row, buy_match, 'BUY', result)
            return

        # Check for sell trade
        sell_match = self.SELL_PATTERN.match(event)
        if sell_match:
            self._parse_trade(row, sell_match, 'SELL', result)
            return

        # Check for position transfer
        transfer_match = self.TRANSFER_PATTERN.match(event)
        if transfer_match:
            self._parse_position_transfer(row, transfer_match, result)
            return

    def _parse_trade(
        self,
        row: pd.Series,
        match: re.Match,
        direction: Literal['BUY', 'SELL'],
        result: SaxoParseResult
    ) -> None:
        """Parse a buy or sell trade."""
        try:
            # Extract from regex match
            quantity_str = match.group(1)
            price_str = match.group(2)
            trade_currency = match.group(3)

            quantity = Decimal(quantity_str)
            if direction == 'SELL':
                quantity = abs(quantity)  # Remove negative sign from quantity

            price = Decimal(price_str)

            # Get other fields from row
            symbol_raw = self._get_str(row, 'Symbole')
            symbol = self._clean_symbol(symbol_raw)
            isin = self._get_str(row, "Code ISIN de l'instrument")
            asset_type = self._get_str(row, 'Type')
            execution_date = pd.to_datetime(row["Date d'opération"]).date()

            # Parse instrument name to extract asset name and exchange
            instrument_str = self._get_str(row, 'Instrument')
            asset_name, exchange = self._parse_instrument_name(instrument_str)

            # "Coût total" includes all costs (broker commission + FX conversion costs)
            # "Coûts de conversion" is the FX-specific cost
            total_cost = abs(self._get_decimal(row, 'Coût total'))
            fx_conversion_cost = abs(self._get_decimal(row, 'Coûts de conversion'))

            # B/P réalisés is realized P/L (only for sells)
            realized_pnl = self._get_decimal(row, 'B/P réalisés')

            # Currency information
            base_currency = self._get_str(row, 'Devise')  # Base/portfolio currency (EUR)
            instrument_currency_column = self._get_str(row, "Devise de l'instrument")  # May be empty

            # FX information
            fx_rate = self._get_decimal(row, 'Taux de change')

            # Determine asset currency
            # Priority: 1) Currency from Événement (trade_currency), 2) Devise de l'instrument, 3) Base currency
            asset_currency = trade_currency
            if not asset_currency and instrument_currency_column:
                asset_currency = instrument_currency_column
            if not asset_currency:
                asset_currency = base_currency

            # "Montant comptabilisé" is the actual cash impact (includes fees for BUY, net of fees for SELL)
            montant_comptabilise = abs(self._get_decimal(row, 'Montant comptabilisé'))

            # Commission from "Coût total"
            # For FX trades: subtract FX conversion cost to get broker commission only
            if asset_currency != base_currency and fx_conversion_cost > 0:
                commission = total_cost - fx_conversion_cost
            else:
                commission = total_cost

            # Calculate inverted FX rate for reference
            inverted_fx_rate = None
            if asset_currency != base_currency and fx_rate and fx_rate != Decimal("1"):
                # Invert the rate to match IBKR convention (EUR/SEK instead of SEK/EUR)
                inverted_fx_rate = Decimal("1") / fx_rate

            # Calculate proceeds (trade value without fees) so that:
            # - Portfolio calculator for BUY: -(proceeds + fees) = -Montant ✓
            # - Portfolio calculator for SELL: +(proceeds - fees) = +Montant ✓
            # Therefore:
            # - For BUY: proceeds = Montant - fees
            # - For SELL: proceeds = Montant + fees
            if direction == 'BUY':
                proceeds = montant_comptabilise - commission
            else:
                proceeds = montant_comptabilise + commission

            trade = ParsedTrade(
                symbol=symbol,
                execution_date=execution_date,
                quantity=quantity if direction == 'BUY' else -quantity,
                price=price,  # Price in asset currency (from Événement)
                proceeds=proceeds,  # Trade amount in EUR (excluding commission)
                commission=commission,  # Broker commission only
                currency=base_currency,  # Transaction currency (EUR)
                asset_currency=asset_currency,  # Asset's currency (SEK, USD, etc. from Événement)
                asset_type=asset_type or 'Stock',
                isin=isin,
                asset_name=asset_name,
                exchange=exchange,
                realized_pnl=realized_pnl,
                fx_rate=inverted_fx_rate,  # Inverted to match IBKR (EUR/SEK)
                fx_cost=fx_conversion_cost,  # FX conversion cost (for reference)
            )
            result.trades.append(trade)

        except (ValueError, InvalidOperation) as e:
            result.errors.append(f"Error parsing trade: {e}")

    def _parse_position_transfer(
        self,
        row: pd.Series,
        match: re.Match,
        result: SaxoParseResult
    ) -> None:
        """Parse a position transfer (incoming securities)."""
        try:
            # Extract from regex match
            quantity_str = match.group(1)
            price_str = match.group(2)
            trade_currency = match.group(3)

            quantity = Decimal(quantity_str)
            cost_basis_price = Decimal(price_str)

            # Get other fields
            symbol_raw = self._get_str(row, 'Symbole')
            symbol = self._clean_symbol(symbol_raw)
            isin = self._get_str(row, "Code ISIN de l'instrument")
            asset_type = self._get_str(row, 'Type')
            execution_date = pd.to_datetime(row["Date d'opération"]).date()
            base_currency = self._get_str(row, 'Devise')
            instrument_currency_column = self._get_str(row, "Devise de l'instrument")

            # Determine asset currency
            # Priority: 1) Currency from Événement (trade_currency), 2) Devise de l'instrument, 3) Base currency
            asset_currency = trade_currency
            if not asset_currency and instrument_currency_column:
                asset_currency = instrument_currency_column
            if not asset_currency:
                asset_currency = base_currency

            # Parse instrument name to extract asset name and exchange
            instrument_str = self._get_str(row, 'Instrument')
            asset_name, exchange = self._parse_instrument_name(instrument_str)

            transfer = ParsedTransfer(
                symbol=symbol,
                execution_date=execution_date,
                quantity=quantity,
                cost_basis_price=cost_basis_price,
                currency=base_currency,
                asset_currency=asset_currency,
                asset_type=asset_type or 'Stock',
                isin=isin,
                asset_name=asset_name,
                exchange=exchange,
            )
            result.transfers.append(transfer)

        except (ValueError, InvalidOperation) as e:
            result.errors.append(f"Error parsing position transfer: {e}")

    def _parse_corporate_action(
        self,
        row: pd.Series,
        event: str,
        result: SaxoParseResult
    ) -> None:
        """Parse 'Opération sur titres' (corporate action)."""
        if 'Dividende en espèces' in event:
            self._parse_dividend(row, result)
        # Other corporate actions like "Conversion", "Place boursière" are ignored
        # as they don't affect cash or positions materially

    def _parse_dividend(self, row: pd.Series, result: SaxoParseResult) -> None:
        """Parse a dividend payment."""
        try:
            symbol_raw = self._get_str(row, 'Symbole')
            symbol = self._clean_symbol(symbol_raw)
            isin = self._get_str(row, "Code ISIN de l'instrument")
            instrument_name = self._get_str(row, 'Instrument')
            execution_date = pd.to_datetime(row["Date d'opération"]).date()
            amount = self._get_decimal(row, 'Montant comptabilisé')
            currency = self._get_str(row, 'Devise')

            # Parse instrument name to extract asset name and exchange
            asset_name, exchange = self._parse_instrument_name(instrument_name)

            dividend = ParsedDividend(
                symbol=symbol,
                isin=isin,
                execution_date=execution_date,
                amount=amount,
                currency=currency,
                instrument_name=instrument_name,
                asset_name=asset_name,
                exchange=exchange,
            )
            result.dividends.append(dividend)

        except (ValueError, InvalidOperation) as e:
            result.errors.append(f"Error parsing dividend: {e}")

    def _parse_cash_transfer(
        self,
        row: pd.Series,
        event: str,
        result: SaxoParseResult
    ) -> None:
        """Parse 'Transfert d'espèces' (cash transfer)."""
        try:
            execution_date = pd.to_datetime(row["Date d'opération"]).date()
            amount = self._get_decimal(row, 'Montant comptabilisé')
            currency = self._get_str(row, 'Devise')

            # Determine type based on amount sign
            movement_type: Literal["DEPOSIT", "WITHDRAWAL"] = (
                "DEPOSIT" if amount > 0 else "WITHDRAWAL"
            )

            # Use event as description
            description = event

            cash_movement = ParsedCashMovement(
                execution_date=execution_date,
                amount=abs(amount),
                currency=currency,
                description=description,
                movement_type=movement_type,
            )
            result.cash_movements.append(cash_movement)

        except (ValueError, InvalidOperation) as e:
            result.errors.append(f"Error parsing cash transfer: {e}")

    def _parse_liquidity_amount(
        self,
        row: pd.Series,
        event: str,
        result: SaxoParseResult
    ) -> None:
        """Parse 'Montant de liquidités' (liquidity amount - fees, rebates, etc.)."""
        try:
            execution_date = pd.to_datetime(row["Date d'opération"]).date()
            amount = self._get_decimal(row, 'Montant comptabilisé')
            currency = self._get_str(row, 'Devise')
            comment = self._get_str(row, 'Commentaire')

            # Build description from event and comment
            description = event
            if comment:
                description = f"{event} - {comment}"

            # If amount is positive, it's a rebate/refund, not a fee
            # If amount is negative, it's a fee
            if amount < 0:
                fee = ParsedFee(
                    execution_date=execution_date,
                    amount=abs(amount),
                    currency=currency,
                    description=description,
                )
                result.fees.append(fee)
            else:
                # Treat positive amounts as deposits (rebates, refunds)
                cash_movement = ParsedCashMovement(
                    execution_date=execution_date,
                    amount=amount,
                    currency=currency,
                    description=description,
                    movement_type="DEPOSIT",
                )
                result.cash_movements.append(cash_movement)

        except (ValueError, InvalidOperation) as e:
            result.errors.append(f"Error parsing liquidity amount: {e}")

    def _get_str(self, row: pd.Series, column: str) -> str:
        """Safely get string value from row."""
        value = row.get(column)
        if pd.isna(value):
            return ""
        return str(value).strip()

    def _get_decimal(self, row: pd.Series, column: str) -> Decimal:
        """Safely get decimal value from row."""
        value = row.get(column)
        if pd.isna(value):
            return Decimal("0")

        try:
            return Decimal(str(value))
        except (ValueError, InvalidOperation):
            return Decimal("0")

    def _parse_instrument_name(self, instrument_str: str) -> tuple[str | None, str | None]:
        """Parse instrument string to extract asset name and exchange.

        Examples:
            "APPLE INC:XNAS" -> ("APPLE INC", "XNAS")
            "LVMH:XPAR" -> ("LVMH", "XPAR")
            "LVMH Nom. Adm.:XPAR" -> ("LVMH", "XPAR")
            "Some Asset" -> ("Some Asset", None)

        Returns:
            (asset_name, exchange) tuple
        """
        if not instrument_str:
            return (None, None)

        # First, try to match the pattern with exchange code
        match = self.EXCHANGE_PATTERN.match(instrument_str)
        if match:
            asset_name = match.group(1).strip()
            exchange = match.group(2).strip()

            # Clean up special annotations like "Nom. Adm." from the asset name
            asset_name = re.sub(r'\s+Nom\.\s*Adm\.\s*$', '', asset_name, flags=re.IGNORECASE)

            return (asset_name, exchange)

        # If no exchange pattern found, return the whole string as asset name
        return (instrument_str.strip(), None)

    def _clean_symbol(self, symbol_str: str) -> str:
        """Clean symbol by removing exchange suffix if present.

        Examples:
            "TTE:xpar" -> "TTE"
            "AAPL:xnas" -> "AAPL"
            "LVMH" -> "LVMH"

        Returns:
            Clean symbol without exchange
        """
        if not symbol_str:
            return ""

        # Remove exchange suffix (pattern: symbol:exchange)
        # Match case-insensitive exchange codes after colon
        cleaned = re.sub(r':x[a-z]{3}$', '', symbol_str, flags=re.IGNORECASE)
        return cleaned.strip().upper()
