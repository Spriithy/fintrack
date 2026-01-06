from datetime import datetime
from sqlalchemy import String, DateTime, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Asset(Base):
    __tablename__ = "assets"

    id: Mapped[int] = mapped_column(primary_key=True)
    symbol: Mapped[str] = mapped_column(String(20), index=True)
    name: Mapped[str] = mapped_column(String(200))
    asset_type: Mapped[str] = mapped_column(String(20))  # STOCK, ETF, BOND, OPTION, CRYPTO, FUND, OTHER
    currency: Mapped[str] = mapped_column(String(3), default="EUR")
    isin: Mapped[str | None] = mapped_column(String(12), nullable=True, index=True)
    exchange: Mapped[str | None] = mapped_column(String(50), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    events: Mapped[list["AssetEvent"]] = relationship(back_populates="asset", cascade="all, delete-orphan")
    transactions: Mapped[list["Transaction"]] = relationship(back_populates="asset")

    __table_args__ = (
        Index("ix_assets_symbol_exchange", "symbol", "exchange"),
    )
