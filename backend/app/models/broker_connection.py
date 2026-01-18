"""Models for broker API connections and portfolio linking."""

from datetime import datetime
from sqlalchemy import String, DateTime, ForeignKey, Boolean, Text, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class BrokerConnection(Base):
    """
    Stores OAuth credentials for broker API connections.

    Supports multiple brokers (Saxo, IBKR, etc.) with encrypted token storage.
    """
    __tablename__ = "broker_connections"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)

    # Broker identifier (e.g., "saxo", "ibkr")
    broker: Mapped[str] = mapped_column(String(50))

    # Broker-specific identifiers (Saxo: AccountKey, ClientKey)
    account_key: Mapped[str | None] = mapped_column(String(100), nullable=True)
    client_key: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # User-friendly display name (e.g., account ID or custom name)
    display_name: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Encrypted OAuth app credentials (user-specific, for OAuth client_id/secret)
    encrypted_app_key: Mapped[str | None] = mapped_column(Text, nullable=True)
    encrypted_app_secret: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Encrypted OAuth tokens (Fernet symmetric encryption)
    encrypted_access_token: Mapped[str | None] = mapped_column(Text, nullable=True)
    encrypted_refresh_token: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Token expiry timestamps
    access_token_expires_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    refresh_token_expires_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    # Connection status
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    last_sync_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    last_error: Mapped[str | None] = mapped_column(String(500), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user: Mapped["User"] = relationship(back_populates="broker_connections")
    linked_portfolios: Mapped[list["PortfolioBrokerLink"]] = relationship(
        back_populates="broker_connection",
        cascade="all, delete-orphan"
    )

    __table_args__ = (
        Index("ix_broker_connections_user_broker", "user_id", "broker"),
    )


class PortfolioBrokerLink(Base):
    """
    Links a portfolio to a broker connection for automatic sync.

    One portfolio can only be linked to one broker connection (unique constraint).
    """
    __tablename__ = "portfolio_broker_links"

    id: Mapped[int] = mapped_column(primary_key=True)
    portfolio_id: Mapped[int] = mapped_column(ForeignKey("portfolios.id"), unique=True, index=True)
    broker_connection_id: Mapped[int] = mapped_column(ForeignKey("broker_connections.id"), index=True)

    # Broker sub-account identifier (for connections with multiple accounts)
    broker_account_id: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Sync preferences
    auto_sync_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    last_sync_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Relationships
    portfolio: Mapped["Portfolio"] = relationship(back_populates="broker_link")
    broker_connection: Mapped["BrokerConnection"] = relationship(back_populates="linked_portfolios")
