"""Interactive Brokers Activity Statement CSV Parser."""

import re
from dataclasses import dataclass, field
from datetime import date, datetime
from decimal import Decimal, InvalidOperation
from typing import Literal
from io import StringIO
import csv


@dataclass
class ParsedTrade:
    """Parsed stock/option trade from IBKR CSV."""
    symbol: str
    execution_date: date
    quantity: Decimal
    price: Decimal
    proceeds: Decimal
    commission: Decimal
    currency: str
    code: str  # O=Open, C=Close, A=Assigned, Ex=Exercised, P=Partial
    asset_category: str = "Stocks"
    # Premium adjustment from exercised/assigned options (added to cost basis)
    option_premium: Decimal = field(default_factory=lambda: Decimal("0"))


@dataclass
class ParsedDividend:
    """Parsed dividend with optional withholding tax."""
    symbol: str
    isin: str | None
    execution_date: date
    amount: Decimal
    currency: str
    per_share: Decimal | None = None
    withholding_tax: Decimal = field(default_factory=lambda: Decimal("0"))


@dataclass
class ParsedCashMovement:
    """Parsed deposit/withdrawal."""
    execution_date: date
    amount: Decimal
    currency: str
    description: str
    movement_type: Literal["DEPOSIT", "WITHDRAWAL"]


@dataclass
class ParsedInterest:
    """Parsed interest payment."""
    execution_date: date
    amount: Decimal
    currency: str
    description: str


@dataclass
class ParsedForexRate:
    """Parsed forex rate from forex trades."""
    execution_date: date
    rate: Decimal  # EUR/USD rate


@dataclass
class ParsedForexTrade:
    """Parsed forex trade (currency conversion)."""
    execution_date: date
    from_currency: str  # Currency being sold
    from_amount: Decimal  # Amount sold (positive)
    to_currency: str  # Currency being bought
    to_amount: Decimal  # Amount bought (positive)
    rate: Decimal  # Exchange rate
    commission: Decimal


@dataclass
class OptionExercise:
    """Tracks option exercise/assignment for cost basis adjustment."""
    underlying: str  # Underlying stock symbol (e.g., "SCHD")
    execution_date: date
    premium_adjustment: Decimal  # Negative = paid (increases cost), Positive = received (decreases cost)
    is_exercise: bool  # True for exercise (Ex), False for assignment (A)


@dataclass
class ParsedOptionPremium:
    """Parsed option premium from opening/closing trades."""
    symbol: str  # Option symbol (e.g., "SCHD 17APR25 25 C")
    underlying: str  # Underlying stock symbol (e.g., "SCHD")
    execution_date: date
    amount: Decimal  # Positive = received, Negative = paid
    commission: Decimal
    currency: str
    action: str  # "SELL_TO_OPEN", "BUY_TO_OPEN", "SELL_TO_CLOSE", "BUY_TO_CLOSE"


@dataclass
class SymbolInfo:
    """Symbol information from Financial Instrument Information section."""
    symbol: str  # Primary/canonical symbol
    aliases: list[str]  # Alternative symbols (e.g., VDIVd for TDIV)
    name: str
    isin: str | None
    asset_type: str  # COMMON, ETF, etc.
    currency: str


@dataclass
class OpenPosition:
    """Open position from Open Positions section."""
    symbol: str
    quantity: Decimal
    currency: str
    cost_basis: Decimal
    market_value: Decimal
    unrealized_pnl: Decimal


@dataclass
class CashSummary:
    """Cash summary from Cash Report section."""
    currency: str
    ending_cash: Decimal
    total_deposits: Decimal
    total_withdrawals: Decimal
    total_dividends: Decimal
    total_withholding_tax: Decimal
    total_commissions: Decimal


@dataclass
class IBKRParseResult:
    """Complete parsed result from IBKR CSV."""
    trades: list[ParsedTrade] = field(default_factory=list)
    dividends: list[ParsedDividend] = field(default_factory=list)
    cash_movements: list[ParsedCashMovement] = field(default_factory=list)
    interest: list[ParsedInterest] = field(default_factory=list)
    forex_rates: list[ParsedForexRate] = field(default_factory=list)
    forex_trades: list[ParsedForexTrade] = field(default_factory=list)
    option_premiums: list[ParsedOptionPremium] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)
    base_currency: str = "EUR"
    # New fields for verification
    symbol_info: dict[str, SymbolInfo] = field(default_factory=dict)  # symbol -> info
    symbol_aliases: dict[str, str] = field(default_factory=dict)  # alias -> canonical
    open_positions: list[OpenPosition] = field(default_factory=list)
    cash_summary: list[CashSummary] = field(default_factory=list)


class IBKRParser:
    """Parser for Interactive Brokers Activity Statement CSV files."""

    # Section identifiers for sections we actually parse
    SECTION_TRADES = "Trades"
    SECTION_DIVIDENDS = "Dividends"
    SECTION_WITHHOLDING = "Withholding Tax"
    SECTION_DEPOSITS = "Deposits & Withdrawals"
    SECTION_INTEREST = "Interest"
    SECTION_ACCOUNT = "Account Information"
    SECTION_INSTRUMENTS = "Financial Instrument Information"
    SECTION_POSITIONS = "Open Positions"
    SECTION_CASH_REPORT = "Cash Report"

    # Sections we recognize but don't parse (to avoid misinterpreting them)
    IGNORED_SECTIONS = {
        "Interest Accruals",
        "Change in Dividend Accruals",
        "Codes",
        "Statement",
        "Net Asset Value",
        "Mark-to-Market Performance Summary",
        "Realized & Unrealized Performance Summary",
        "Forex Balances",
        "Change in NAV",
        "Notes/Legal Notes",
        "Fees",
    }

    # ISIN extraction pattern from dividend/withholding description
    # Format: "SYMBOL(ISIN) Cash Dividend..."
    ISIN_PATTERN = re.compile(r"\(([A-Z]{2}[A-Z0-9]{9}\d)\)")

    # Symbol extraction pattern
    SYMBOL_PATTERN = re.compile(r"^([A-Z0-9]+)\s*\(")

    # Per share amount pattern
    PER_SHARE_PATTERN = re.compile(r"(\d+\.?\d*)\s+per\s+Share", re.IGNORECASE)

    def parse(self, file_content: bytes) -> IBKRParseResult:
        """Parse IBKR CSV file content."""
        result = IBKRParseResult()

        # Decode content (handle BOM)
        try:
            content = file_content.decode("utf-8-sig")
        except UnicodeDecodeError:
            content = file_content.decode("latin-1")

        # Parse CSV
        reader = csv.reader(StringIO(content))
        rows = list(reader)

        # Process rows by section
        current_section = None
        section_rows: list[list[str]] = []

        for row in rows:
            if not row:
                continue

            first_col = row[0].strip()

            # Check if this starts an ignored section (stop parsing current section)
            if first_col in self.IGNORED_SECTIONS:
                # Process previous section before switching to ignored
                if current_section and section_rows:
                    self._process_section(current_section, section_rows, result)
                current_section = None
                section_rows = []
                continue

            # Check if this starts a new section we want to parse
            if first_col in [
                self.SECTION_TRADES,
                self.SECTION_DIVIDENDS,
                self.SECTION_WITHHOLDING,
                self.SECTION_DEPOSITS,
                self.SECTION_INTEREST,
                self.SECTION_ACCOUNT,
                self.SECTION_INSTRUMENTS,
                self.SECTION_POSITIONS,
                self.SECTION_CASH_REPORT,
            ]:
                # If same section, just add row (don't restart)
                if first_col == current_section:
                    section_rows.append(row)
                else:
                    # Process previous section before starting new one
                    if current_section and section_rows:
                        self._process_section(current_section, section_rows, result)
                    current_section = first_col
                    section_rows = [row]
            elif current_section:
                # Add row to current section
                section_rows.append(row)

        # Process final section
        if current_section and section_rows:
            self._process_section(current_section, section_rows, result)

        # Merge withholding tax into dividends
        self._merge_withholding_tax(result)

        # Normalize symbols using alias map (VDIVd -> TDIV, etc.)
        self._normalize_symbols(result)

        return result

    def _process_section(
        self, section: str, rows: list[list[str]], result: IBKRParseResult
    ) -> None:
        """Process a section's data rows."""
        if section == self.SECTION_ACCOUNT:
            self._parse_account_section(rows, result)
        elif section == self.SECTION_TRADES:
            self._parse_trades_section(rows, result)
        elif section == self.SECTION_DIVIDENDS:
            self._parse_dividends_section(rows, result)
        elif section == self.SECTION_WITHHOLDING:
            self._parse_withholding_section(rows, result)
        elif section == self.SECTION_DEPOSITS:
            self._parse_deposits_section(rows, result)
        elif section == self.SECTION_INTEREST:
            self._parse_interest_section(rows, result)
        elif section == self.SECTION_INSTRUMENTS:
            self._parse_instruments_section(rows, result)
        elif section == self.SECTION_POSITIONS:
            self._parse_positions_section(rows, result)
        elif section == self.SECTION_CASH_REPORT:
            self._parse_cash_report_section(rows, result)

    def _parse_account_section(
        self, rows: list[list[str]], result: IBKRParseResult
    ) -> None:
        """Parse Account Information section for base currency."""
        for row in rows:
            if len(row) >= 4 and row[1] == "Data" and row[2] == "Base Currency":
                result.base_currency = row[3].strip()
                break

    def _parse_trades_section(
        self, rows: list[list[str]], result: IBKRParseResult
    ) -> None:
        """Parse Trades section for stock trades and forex rates."""
        # Trades format:
        # 0:Section, 1:Type, 2:DataDiscriminator, 3:AssetCategory, 4:Currency,
        # 5:Symbol, 6:DateTime, 7:Quantity, 8:T.Price, 9:C.Price, 10:Proceeds,
        # 11:Comm/Fee, 12:Basis, 13:RealizedP/L, 14:MTMP/L, 15:Code

        # Collect option exercises/assignments for premium adjustment
        option_exercises: list[OptionExercise] = []
        # Track option symbols that are exercised/assigned (to exclude from premium list)
        exercised_option_symbols: set[str] = set()

        for row in rows:
            if len(row) < 12:
                continue

            # Skip non-data rows
            if row[1] != "Data" or row[2] != "Order":
                continue

            asset_category = row[3].strip()
            currency = row[4].strip()
            symbol = row[5].strip()

            # Handle Forex trades for FX rate extraction
            if asset_category == "Forex":
                self._parse_forex_trade(row, result)
                continue

            # Handle option trades
            if asset_category == "Equity and Index Options":
                code = row[15].strip() if len(row) > 15 else ""

                # Exercise/assignment trades: track for cost basis adjustment
                if "Ex" in code or "A" in code:
                    exercise = self._parse_option_exercise(row)
                    if exercise:
                        option_exercises.append(exercise)
                    # Track this option symbol so we don't double-count the premium
                    exercised_option_symbols.add(symbol)
                else:
                    # Regular option trades: record premium received/paid
                    premium = self._parse_option_premium(row)
                    if premium:
                        result.option_premiums.append(premium)
                continue

            # Parse stock trade
            try:
                trade = self._parse_single_trade(row)
                if trade:
                    result.trades.append(trade)
            except Exception as e:
                result.errors.append(f"Error parsing trade row: {e}")

        # Apply option premiums to stock trades from exercise/assignment
        self._apply_option_premiums(result.trades, option_exercises)

        # Filter out option premiums for exercised/assigned options
        # (those premiums are already incorporated into stock cost basis)
        result.option_premiums = [
            p for p in result.option_premiums
            if p.symbol not in exercised_option_symbols
        ]

    def _parse_option_exercise(self, row: list[str]) -> OptionExercise | None:
        """Parse option trade to extract exercise/assignment premium info."""
        try:
            symbol = row[5].strip()  # e.g., "SCHD 17APR25 25 C"
            code = row[15].strip() if len(row) > 15 else ""

            # Extract underlying symbol (first part before space)
            underlying = symbol.split()[0] if symbol else ""
            if not underlying:
                return None

            # Parse datetime
            datetime_str = row[6].strip().strip('"')
            execution_date = datetime.strptime(
                datetime_str, "%Y-%m-%d, %H:%M:%S"
            ).date()

            # The basis field contains the premium adjustment
            # Negative basis = premium paid (increases stock cost)
            # Positive basis = premium received (decreases stock cost)
            basis = self._parse_decimal(row[12])

            is_exercise = "Ex" in code

            return OptionExercise(
                underlying=underlying,
                execution_date=execution_date,
                premium_adjustment=basis,
                is_exercise=is_exercise,
            )
        except (ValueError, IndexError, InvalidOperation):
            return None

    def _parse_option_premium(self, row: list[str]) -> ParsedOptionPremium | None:
        """Parse option trade to extract premium received/paid."""
        try:
            symbol = row[5].strip()  # e.g., "SCHD 17APR25 25 C"
            currency = row[4].strip()
            code = row[15].strip() if len(row) > 15 else ""

            # Extract underlying symbol (first part before space)
            underlying = symbol.split()[0] if symbol else ""
            if not underlying:
                return None

            # Parse datetime
            datetime_str = row[6].strip().strip('"')
            execution_date = datetime.strptime(
                datetime_str, "%Y-%m-%d, %H:%M:%S"
            ).date()

            quantity = self._parse_decimal(row[7])
            proceeds = self._parse_decimal(row[10])
            commission = abs(self._parse_decimal(row[11]))

            # Determine action based on quantity and code
            # O = Open, C = Close
            is_open = "O" in code
            is_close = "C" in code

            if quantity < 0:  # Selling options
                action = "SELL_TO_OPEN" if is_open else "SELL_TO_CLOSE"
            else:  # Buying options
                action = "BUY_TO_OPEN" if is_open else "BUY_TO_CLOSE"

            # Proceeds: positive = received money, negative = paid money
            # We want amount to reflect cash flow: positive = received, negative = paid
            amount = proceeds

            return ParsedOptionPremium(
                symbol=symbol,
                underlying=underlying,
                execution_date=execution_date,
                amount=amount,
                commission=commission,
                currency=currency,
                action=action,
            )
        except (ValueError, IndexError, InvalidOperation):
            return None

    def _apply_option_premiums(
        self, trades: list[ParsedTrade], exercises: list[OptionExercise]
    ) -> None:
        """Apply option premiums to stock trades from exercise/assignment."""
        # Build lookup: (underlying, date, is_exercise) -> premium_adjustment
        exercise_map: dict[tuple[str, date, bool], Decimal] = {}
        for ex in exercises:
            key = (ex.underlying, ex.execution_date, ex.is_exercise)
            # Sum premiums if multiple options exercised/assigned same day
            if key in exercise_map:
                exercise_map[key] += ex.premium_adjustment
            else:
                exercise_map[key] = ex.premium_adjustment

        # Adjust stock trades with Ex;O or A;O codes
        for trade in trades:
            if trade.asset_category != "Stocks":
                continue

            is_exercise = "Ex" in trade.code
            is_assignment = "A" in trade.code

            if not (is_exercise or is_assignment):
                continue

            # Look up premium adjustment
            key = (trade.symbol, trade.execution_date, is_exercise)
            if key in exercise_map:
                # Premium adjustment: negative = paid (cost), positive = received (credit)
                # We negate it so positive = increases cost basis
                trade.option_premium = -exercise_map[key]

    def _parse_single_trade(self, row: list[str]) -> ParsedTrade | None:
        """Parse a single trade row."""
        try:
            asset_category = row[3].strip()
            currency = row[4].strip()
            symbol = row[5].strip()

            # Parse datetime (format: "2025-04-07, 09:34:08")
            datetime_str = row[6].strip().strip('"')
            execution_date = datetime.strptime(
                datetime_str, "%Y-%m-%d, %H:%M:%S"
            ).date()

            quantity = self._parse_decimal(row[7])
            price = self._parse_decimal(row[8])
            proceeds = self._parse_decimal(row[10])
            commission = abs(self._parse_decimal(row[11]))
            code = row[15].strip() if len(row) > 15 else ""

            return ParsedTrade(
                symbol=symbol,
                execution_date=execution_date,
                quantity=quantity,
                price=price,
                proceeds=proceeds,
                commission=commission,
                currency=currency,
                code=code,
                asset_category=asset_category,
            )
        except (ValueError, IndexError, InvalidOperation) as e:
            return None

    def _parse_forex_trade(
        self, row: list[str], result: IBKRParseResult
    ) -> None:
        """Parse Forex trade to extract rate and currency conversion details.

        Forex row format:
        - 4: Currency (quote currency, e.g., USD for EUR.USD)
        - 5: Symbol (e.g., EUR.USD - base.quote)
        - 6: DateTime
        - 7: Quantity (amount of base currency, negative = selling base)
        - 8: T.Price (exchange rate)
        - 10: Proceeds (amount in quote currency)
        - 11: Comm/Fee
        """
        try:
            symbol = row[5].strip()

            # Only interested in EUR.USD pairs
            if "EUR" not in symbol or "USD" not in symbol:
                return

            # Parse datetime
            datetime_str = row[6].strip().strip('"')
            execution_date = datetime.strptime(
                datetime_str, "%Y-%m-%d, %H:%M:%S"
            ).date()

            # T. Price is the FX rate
            rate = self._parse_decimal(row[8])

            if rate and rate > 0:
                result.forex_rates.append(
                    ParsedForexRate(execution_date=execution_date, rate=rate)
                )

            # Parse the trade details for cash balance tracking
            quantity = self._parse_decimal(row[7])  # EUR amount (negative = selling EUR)
            proceeds = self._parse_decimal(row[10])  # USD amount
            commission = abs(self._parse_decimal(row[11]))

            # Determine direction: selling EUR for USD, or buying EUR with USD
            if quantity < 0:
                # Selling EUR, receiving USD
                result.forex_trades.append(ParsedForexTrade(
                    execution_date=execution_date,
                    from_currency="EUR",
                    from_amount=abs(quantity),
                    to_currency="USD",
                    to_amount=abs(proceeds),
                    rate=rate,
                    commission=commission,
                ))
            else:
                # Buying EUR, paying USD
                result.forex_trades.append(ParsedForexTrade(
                    execution_date=execution_date,
                    from_currency="USD",
                    from_amount=abs(proceeds),
                    to_currency="EUR",
                    to_amount=abs(quantity),
                    rate=rate,
                    commission=commission,
                ))

        except (ValueError, IndexError, InvalidOperation):
            pass

    def _parse_dividends_section(
        self, rows: list[list[str]], result: IBKRParseResult
    ) -> None:
        """Parse Dividends section."""
        # Dividends format:
        # 0:Section, 1:Type, 2:Currency, 3:Date, 4:Description, 5:Amount

        for row in rows:
            if len(row) < 6:
                continue

            # Skip non-data rows and totals
            if row[1] != "Data":
                continue

            # Skip total rows
            if row[2] in ("Total", "Total in EUR", "Total Dividends in EUR"):
                continue

            try:
                currency = row[2].strip()
                date_str = row[3].strip()
                description = row[4].strip()
                amount = self._parse_decimal(row[5])

                # Parse date
                execution_date = datetime.strptime(date_str, "%Y-%m-%d").date()

                # Extract symbol and ISIN from description
                # Format: "SYMBOL(ISIN) Cash Dividend..."
                symbol_match = self.SYMBOL_PATTERN.match(description)
                symbol = symbol_match.group(1) if symbol_match else ""

                isin_match = self.ISIN_PATTERN.search(description)
                isin = isin_match.group(1) if isin_match else None

                # Extract per share amount
                per_share_match = self.PER_SHARE_PATTERN.search(description)
                per_share = (
                    Decimal(per_share_match.group(1))
                    if per_share_match
                    else None
                )

                if symbol and amount:
                    result.dividends.append(
                        ParsedDividend(
                            symbol=symbol,
                            isin=isin,
                            execution_date=execution_date,
                            amount=amount,
                            currency=currency,
                            per_share=per_share,
                        )
                    )
            except Exception as e:
                result.errors.append(f"Error parsing dividend row: {e}")

    def _parse_withholding_section(
        self, rows: list[list[str]], result: IBKRParseResult
    ) -> None:
        """Parse Withholding Tax section (temporary storage for merging)."""
        # Store withholding tax entries for later merging
        # Format: 0:Section, 1:Type, 2:Currency, 3:Date, 4:Description, 5:Amount, 6:Code

        self._withholding_entries: list[dict] = []

        for row in rows:
            if len(row) < 6:
                continue

            if row[1] != "Data":
                continue

            # Skip total rows
            if row[2] in ("Total", "Total in EUR", "Total Withholding Tax in EUR"):
                continue

            try:
                currency = row[2].strip()
                date_str = row[3].strip()
                description = row[4].strip()
                amount = abs(self._parse_decimal(row[5]))  # Make positive

                execution_date = datetime.strptime(date_str, "%Y-%m-%d").date()

                # Extract symbol
                symbol_match = self.SYMBOL_PATTERN.match(description)
                symbol = symbol_match.group(1) if symbol_match else ""

                if symbol and amount:
                    self._withholding_entries.append({
                        "symbol": symbol,
                        "date": execution_date,
                        "amount": amount,
                        "currency": currency,
                    })
            except Exception:
                pass

    def _merge_withholding_tax(self, result: IBKRParseResult) -> None:
        """Match withholding tax entries to dividends by date and symbol."""
        if not hasattr(self, "_withholding_entries"):
            return

        for wh in self._withholding_entries:
            # Find matching dividend
            for div in result.dividends:
                if (
                    div.symbol == wh["symbol"]
                    and div.execution_date == wh["date"]
                    and div.currency == wh["currency"]
                ):
                    div.withholding_tax = wh["amount"]
                    break

    def _parse_deposits_section(
        self, rows: list[list[str]], result: IBKRParseResult
    ) -> None:
        """Parse Deposits & Withdrawals section."""
        # Format: 0:Section, 1:Type, 2:Currency, 3:SettleDate, 4:Description, 5:Amount

        for row in rows:
            if len(row) < 6:
                continue

            if row[1] != "Data":
                continue

            # Skip total/summary rows
            currency_field = row[2].strip()
            if currency_field.startswith("Total"):
                continue

            try:
                currency = currency_field
                date_str = row[3].strip()
                description = row[4].strip()
                amount = self._parse_decimal(row[5])

                # Skip rows with empty date (usually summary rows)
                if not date_str:
                    continue

                execution_date = datetime.strptime(date_str, "%Y-%m-%d").date()

                # Determine type based on amount sign
                movement_type: Literal["DEPOSIT", "WITHDRAWAL"] = (
                    "DEPOSIT" if amount > 0 else "WITHDRAWAL"
                )

                result.cash_movements.append(
                    ParsedCashMovement(
                        execution_date=execution_date,
                        amount=abs(amount),
                        currency=currency,
                        description=description,
                        movement_type=movement_type,
                    )
                )
            except Exception as e:
                result.errors.append(f"Error parsing deposit/withdrawal: {e}")

    def _parse_interest_section(
        self, rows: list[list[str]], result: IBKRParseResult
    ) -> None:
        """Parse Interest section."""
        # Format: 0:Section, 1:Type, 2:Currency, 3:Date, 4:Description, 5:Amount

        for row in rows:
            if len(row) < 6:
                continue

            if row[1] != "Data":
                continue

            # Skip total/summary rows
            currency_field = row[2].strip()
            if currency_field.startswith("Total"):
                continue

            try:
                currency = currency_field
                date_str = row[3].strip()
                description = row[4].strip()
                amount = self._parse_decimal(row[5])

                # Skip rows with empty date (usually summary rows)
                if not date_str:
                    continue

                execution_date = datetime.strptime(date_str, "%Y-%m-%d").date()

                # Only include positive interest (income)
                if amount > 0:
                    result.interest.append(
                        ParsedInterest(
                            execution_date=execution_date,
                            amount=amount,
                            currency=currency,
                            description=description,
                        )
                    )
            except Exception as e:
                result.errors.append(f"Error parsing interest: {e}")

    def _parse_decimal(self, value: str) -> Decimal:
        """Parse a decimal value from string, handling commas and empty values."""
        if not value or value.strip() in ("", "--"):
            return Decimal("0")

        # Remove commas used as thousand separators
        cleaned = value.strip().replace(",", "").replace('"', "")

        return Decimal(cleaned)

    def _parse_instruments_section(
        self, rows: list[list[str]], result: IBKRParseResult
    ) -> None:
        """Parse Financial Instrument Information section for symbol aliases and ISIN."""
        # Format for stocks:
        # 0:Section, 1:Type, 2:AssetCategory, 3:Symbol, 4:Description,
        # 5:Conid, 6:SecurityID(ISIN), 7:Underlying, 8:Exchange, 9:Multiplier, 10:Type

        for row in rows:
            if len(row) < 10:
                continue

            if row[1] != "Data":
                continue

            asset_category = row[2].strip()

            # Only process stocks (includes ETFs)
            if asset_category != "Stocks":
                continue

            try:
                symbol_field = row[3].strip().strip('"')
                name = row[4].strip()
                isin = row[6].strip() if len(row) > 6 else None
                underlying = row[7].strip() if len(row) > 7 else symbol_field
                asset_type = row[10].strip() if len(row) > 10 else "COMMON"

                # Parse symbol field which may contain aliases: "VDIVd, TDIV"
                symbols = [s.strip() for s in symbol_field.split(",")]
                primary_symbol = underlying if underlying else symbols[0]

                # Determine currency from exchange
                exchange = row[8].strip() if len(row) > 8 else ""
                currency = "EUR" if exchange in ("AEB", "IBIS2", "BVME.ETF") else "USD"

                # Create symbol info
                info = SymbolInfo(
                    symbol=primary_symbol,
                    aliases=symbols if len(symbols) > 1 else [],
                    name=name,
                    isin=isin if isin else None,
                    asset_type=asset_type,
                    currency=currency,
                )
                result.symbol_info[primary_symbol] = info

                # Build alias map
                for sym in symbols:
                    if sym != primary_symbol:
                        result.symbol_aliases[sym] = primary_symbol

            except Exception as e:
                result.errors.append(f"Error parsing instrument info: {e}")

    def _parse_positions_section(
        self, rows: list[list[str]], result: IBKRParseResult
    ) -> None:
        """Parse Open Positions section for current holdings."""
        # Format:
        # 0:Section, 1:Type, 2:DataDiscriminator, 3:AssetCategory, 4:Currency, 5:Symbol,
        # 6:Quantity, 7:Mult, 8:CostPrice, 9:CostBasis, 10:ClosePrice, 11:Value, 12:UnrealizedP/L

        for row in rows:
            if len(row) < 13:
                continue

            # Only process Data rows with Summary discriminator (not Total)
            if row[1] != "Data" or row[2] != "Summary":
                continue

            asset_category = row[3].strip()
            if asset_category != "Stocks":
                continue

            try:
                currency = row[4].strip()
                symbol = row[5].strip()
                quantity = self._parse_decimal(row[6])
                cost_basis = self._parse_decimal(row[9])
                market_value = self._parse_decimal(row[11])
                unrealized_pnl = self._parse_decimal(row[12])

                # Normalize symbol using alias map
                symbol = result.symbol_aliases.get(symbol, symbol)

                result.open_positions.append(
                    OpenPosition(
                        symbol=symbol,
                        quantity=quantity,
                        currency=currency,
                        cost_basis=cost_basis,
                        market_value=market_value,
                        unrealized_pnl=unrealized_pnl,
                    )
                )
            except Exception as e:
                result.errors.append(f"Error parsing position: {e}")

    def _parse_cash_report_section(
        self, rows: list[list[str]], result: IBKRParseResult
    ) -> None:
        """Parse Cash Report section for cash summary."""
        # Format:
        # 0:Section, 1:Type, 2:LineType, 3:Currency, 4:Total, ...

        # Group data by currency
        cash_data: dict[str, dict] = {}

        for row in rows:
            if len(row) < 5:
                continue

            if row[1] != "Data":
                continue

            try:
                line_type = row[2].strip()
                currency = row[3].strip()

                # Skip base currency summary - we want individual currencies
                if currency == "Base Currency Summary":
                    continue

                # Skip non-currency rows
                if not currency or currency in ("", "Total"):
                    continue

                # Initialize currency data
                if currency not in cash_data:
                    cash_data[currency] = {
                        "ending_cash": Decimal("0"),
                        "deposits": Decimal("0"),
                        "withdrawals": Decimal("0"),
                        "dividends": Decimal("0"),
                        "withholding": Decimal("0"),
                        "commissions": Decimal("0"),
                    }

                amount = self._parse_decimal(row[4])

                # Update based on line type
                if line_type == "Ending Cash":
                    cash_data[currency]["ending_cash"] = amount
                elif line_type == "Deposits":
                    cash_data[currency]["deposits"] += amount
                elif line_type == "Withdrawals":
                    cash_data[currency]["withdrawals"] += abs(amount)
                elif line_type == "Dividends":
                    cash_data[currency]["dividends"] += amount
                elif line_type == "Withholding Tax":
                    cash_data[currency]["withholding"] += abs(amount)
                elif line_type == "Commissions":
                    cash_data[currency]["commissions"] += abs(amount)

            except Exception:
                pass

        # Convert to CashSummary objects
        for currency, data in cash_data.items():
            result.cash_summary.append(
                CashSummary(
                    currency=currency,
                    ending_cash=data["ending_cash"],
                    total_deposits=data["deposits"],
                    total_withdrawals=data["withdrawals"],
                    total_dividends=data["dividends"],
                    total_withholding_tax=data["withholding"],
                    total_commissions=data["commissions"],
                )
            )

    def _normalize_symbols(self, result: IBKRParseResult) -> None:
        """Normalize all symbols using the alias map."""
        if not result.symbol_aliases:
            return

        # Normalize trades
        for trade in result.trades:
            if trade.symbol in result.symbol_aliases:
                trade.symbol = result.symbol_aliases[trade.symbol]

        # Normalize dividends
        for div in result.dividends:
            if div.symbol in result.symbol_aliases:
                div.symbol = result.symbol_aliases[div.symbol]
            # Also enrich ISIN from symbol_info if missing
            if not div.isin and div.symbol in result.symbol_info:
                div.isin = result.symbol_info[div.symbol].isin
