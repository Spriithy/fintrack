from datetime import datetime, date
from sqlalchemy import String, DateTime, Date, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Portfolio(Base):
    __tablename__ = "portfolios"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    name: Mapped[str] = mapped_column(String(100))
    broker: Mapped[str] = mapped_column(String(100))
    account_type: Mapped[str] = mapped_column(String(50))  # PEA, CTO, AV, Livret A, PEE, PER, etc.
    currency: Mapped[str] = mapped_column(String(3), default="EUR")
    opened_at: Mapped[date | None] = mapped_column(Date, nullable=True)  # When the account was opened
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user: Mapped["User"] = relationship(back_populates="portfolios")
    transactions: Mapped[list["Transaction"]] = relationship(back_populates="portfolio", cascade="all, delete-orphan")
    broker_link: Mapped["PortfolioBrokerLink | None"] = relationship(
        back_populates="portfolio",
        uselist=False,
        cascade="all, delete-orphan"
    )
