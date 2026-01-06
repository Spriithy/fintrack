from datetime import datetime, date
from sqlalchemy import String, DateTime, Date, Integer, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class AssetEvent(Base):
    __tablename__ = "asset_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    asset_id: Mapped[int] = mapped_column(ForeignKey("assets.id"), index=True)
    event_type: Mapped[str] = mapped_column(String(20))  # SPLIT, REVERSE_SPLIT, SYMBOL_CHANGE, etc.
    effective_date: Mapped[date] = mapped_column(Date)
    ratio_from: Mapped[int] = mapped_column(Integer, default=1)  # e.g., 1 for 1:4 split
    ratio_to: Mapped[int] = mapped_column(Integer, default=1)    # e.g., 4 for 1:4 split
    notes: Mapped[str | None] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    asset: Mapped["Asset"] = relationship(back_populates="events")
