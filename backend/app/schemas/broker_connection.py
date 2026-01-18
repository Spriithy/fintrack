"""Pydantic schemas for broker connection API."""

from datetime import datetime
from pydantic import BaseModel


class BrokerConnectionResponse(BaseModel):
    """Response schema for broker connection."""

    id: int
    broker: str
    display_name: str | None
    is_active: bool
    last_sync_at: datetime | None
    last_error: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class BrokerConnectionListResponse(BaseModel):
    """Response schema for list of broker connections."""

    connections: list[BrokerConnectionResponse]


class SaxoAuthUrlResponse(BaseModel):
    """Response schema for Saxo OAuth authorization URL."""

    auth_url: str
    state: str
    connection_id: int


class SaxoInitRequest(BaseModel):
    """Request schema for initiating Saxo OAuth with user credentials."""

    app_key: str
    app_secret: str


class OAuthCallbackRequest(BaseModel):
    """Request schema for OAuth callback."""

    code: str
    state: str
    connection_id: int


class LinkPortfolioRequest(BaseModel):
    """Request schema for linking a portfolio to a broker connection."""

    portfolio_id: int
    broker_account_id: str | None = None
    auto_sync_enabled: bool = False


class PortfolioBrokerLinkResponse(BaseModel):
    """Response schema for portfolio broker link."""

    id: int
    portfolio_id: int
    broker_connection_id: int
    broker_account_id: str | None
    auto_sync_enabled: bool
    last_sync_at: datetime | None
    created_at: datetime

    model_config = {"from_attributes": True}


class SyncResultResponse(BaseModel):
    """Response schema for sync operation result."""

    portfolio_id: int
    portfolio_name: str
    synced_count: int
    skipped_count: int
    error_count: int
    errors: list[str]


class BrokerAccountResponse(BaseModel):
    """A broker account available for import."""

    account_key: str
    account_id: str
    display_name: str
    currency: str
    is_linked: bool
    linked_portfolio_id: int | None


class ImportAccountRequest(BaseModel):
    """Request to import a single broker account."""

    account_key: str
    account_id: str
    name: str  # Portfolio name
    account_type: str  # French type: PEA, CTO, AV, etc.
    currency: str


class ImportAccountsRequest(BaseModel):
    """Request to import multiple accounts."""

    accounts: list[ImportAccountRequest]


class ImportedPortfolioResponse(BaseModel):
    """Response for an imported portfolio."""

    portfolio_id: int
    portfolio_name: str
    broker_account_id: str
    link_id: int
    transactions_imported: int
    transactions_skipped: int
