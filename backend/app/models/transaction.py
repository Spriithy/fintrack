from datetime import datetime, date
from decimal import Decimal
from sqlalchemy import String, DateTime, Date, Numeric, ForeignKey, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Transaction(Base):
    """
    Represents a financial operation in a portfolio.

    Types:
    - DEPOSIT: Money coming into the portfolio
    - WITHDRAWAL: Money going out of the portfolio
    - BUY: Purchasing an asset
    - SELL: Selling an asset
    - DIVIDEND: Receiving dividend payment
    - INTEREST: Interest earned
    - FEE: Standalone fee
    - OPTION_PREMIUM: Option premium received (positive) or paid (negative)
    - FOREX: Currency exchange (negative = outflow, positive = inflow)
    - TRANSFER: Position transfer (incoming securities from another broker, no cash impact)
    """
    __tablename__ = "transactions"

    id: Mapped[int] = mapped_column(primary_key=True)
    portfolio_id: Mapped[int] = mapped_column(ForeignKey("portfolios.id"), index=True)
    asset_id: Mapped[int | None] = mapped_column(ForeignKey("assets.id"), nullable=True, index=True)

    # Operation type
    type: Mapped[str] = mapped_column(String(20))  # DEPOSIT, WITHDRAWAL, BUY, SELL, DIVIDEND, INTEREST, FEE

    # Dates
    execution_date: Mapped[date] = mapped_column(Date)
    ex_date: Mapped[date | None] = mapped_column(Date, nullable=True)  # For dividends

    # Quantities and prices
    quantity: Mapped[Decimal | None] = mapped_column(Numeric(18, 8), nullable=True)
    price: Mapped[Decimal | None] = mapped_column(Numeric(18, 8), nullable=True)  # Price per unit
    amount: Mapped[Decimal] = mapped_column(Numeric(18, 2))  # Total amount
    currency: Mapped[str] = mapped_column(String(3), default="EUR")

    # Costs
    fees: Mapped[Decimal] = mapped_column(Numeric(18, 2), default=Decimal("0"))
    taxes: Mapped[Decimal] = mapped_column(Numeric(18, 2), default=Decimal("0"))

    # FX rate to EUR at execution time (for non-EUR transactions)
    fx_rate: Mapped[Decimal | None] = mapped_column(Numeric(18, 6), nullable=True)

    notes: Mapped[str | None] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    portfolio: Mapped["Portfolio"] = relationship(back_populates="transactions")
    asset: Mapped["Asset | None"] = relationship(back_populates="transactions")

    __table_args__ = (
        Index("ix_transactions_portfolio_date", "portfolio_id", "execution_date"),
        Index("ix_transactions_portfolio_type", "portfolio_id", "type"),
    )
