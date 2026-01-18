"""API router for broker connections management."""

import secrets
from datetime import datetime

from fastapi import APIRouter, HTTPException, status

from app.dependencies import CurrentUser, DbSession
from app.models import BrokerConnection, Portfolio, PortfolioBrokerLink
from app.schemas.broker_connection import (
    BrokerConnectionResponse,
    SaxoAuthUrlResponse,
    SaxoInitRequest,
    OAuthCallbackRequest,
    LinkPortfolioRequest,
    PortfolioBrokerLinkResponse,
    BrokerAccountResponse,
    ImportAccountsRequest,
    ImportedPortfolioResponse,
    SyncResultResponse,
)
from app.services.saxo_oauth_service import SaxoOAuthService
from app.services.saxo_api_service import SaxoApiService, SaxoApiError
from app.services.saxo_sync_service import SaxoSyncService
from app.utils.encryption import encrypt_token, decrypt_token

router = APIRouter(prefix="/api/broker-connections", tags=["broker-connections"])


@router.get("", response_model=list[BrokerConnectionResponse])
async def list_connections(user: CurrentUser, db: DbSession):
    """List all broker connections for the current user."""
    connections = (
        db.query(BrokerConnection)
        .filter(BrokerConnection.user_id == user.id)
        .order_by(BrokerConnection.created_at.desc())
        .all()
    )
    return connections


@router.get("/{connection_id}", response_model=BrokerConnectionResponse)
async def get_connection(connection_id: int, user: CurrentUser, db: DbSession):
    """Get a specific broker connection."""
    connection = (
        db.query(BrokerConnection)
        .filter(
            BrokerConnection.id == connection_id,
            BrokerConnection.user_id == user.id,
        )
        .first()
    )
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")
    return connection


@router.delete("/{connection_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_connection(connection_id: int, user: CurrentUser, db: DbSession):
    """Delete a broker connection."""
    connection = (
        db.query(BrokerConnection)
        .filter(
            BrokerConnection.id == connection_id,
            BrokerConnection.user_id == user.id,
        )
        .first()
    )
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")

    db.delete(connection)
    db.commit()


@router.post("/saxo/init", response_model=SaxoAuthUrlResponse)
async def init_saxo_connection(
    request: SaxoInitRequest,
    user: CurrentUser,
    db: DbSession,
):
    """
    Initialize Saxo OAuth connection with user-provided app credentials.

    Creates a pending broker connection and returns the OAuth authorization URL.
    The user should be redirected to this URL to authorize the application.
    """
    # Check if user already has a pending Saxo connection (no tokens yet)
    existing_pending = (
        db.query(BrokerConnection)
        .filter(
            BrokerConnection.user_id == user.id,
            BrokerConnection.broker == "saxo",
            BrokerConnection.encrypted_access_token.is_(None),
        )
        .first()
    )

    if existing_pending:
        # Update existing pending connection with new credentials
        existing_pending.encrypted_app_key = encrypt_token(request.app_key)
        existing_pending.encrypted_app_secret = encrypt_token(request.app_secret)
        existing_pending.updated_at = datetime.utcnow()
        db.commit()
        connection = existing_pending
    else:
        # Create new pending connection with encrypted app credentials
        connection = BrokerConnection(
            user_id=user.id,
            broker="saxo",
            encrypted_app_key=encrypt_token(request.app_key),
            encrypted_app_secret=encrypt_token(request.app_secret),
            is_active=False,  # Not active until OAuth completes
        )
        db.add(connection)
        db.commit()
        db.refresh(connection)

    # Generate cryptographically secure state with connection context
    state = f"conn_{connection.id}_{secrets.token_urlsafe(32)}"
    auth_url = SaxoOAuthService.get_authorization_url(request.app_key, state)

    return SaxoAuthUrlResponse(auth_url=auth_url, state=state, connection_id=connection.id)


@router.post("/saxo/callback", response_model=BrokerConnectionResponse)
async def handle_saxo_callback(
    request: OAuthCallbackRequest,
    user: CurrentUser,
    db: DbSession,
):
    """
    Handle OAuth callback from Saxo and complete the broker connection.

    This endpoint:
    1. Verifies the connection belongs to the user
    2. Exchanges the authorization code for tokens using stored app credentials
    3. Fetches account info to get identifiers
    4. Checks if the account is a trial/sim account (rejects if so)
    5. Updates the broker connection with encrypted tokens
    """
    # Find the pending connection
    connection = (
        db.query(BrokerConnection)
        .filter(
            BrokerConnection.id == request.connection_id,
            BrokerConnection.user_id == user.id,
            BrokerConnection.broker == "saxo",
        )
        .first()
    )
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")

    # Verify state matches connection ID (CSRF check)
    if not request.state.startswith(f"conn_{connection.id}_"):
        raise HTTPException(status_code=400, detail="Invalid state parameter")

    # Verify app credentials exist
    if not connection.encrypted_app_key or not connection.encrypted_app_secret:
        raise HTTPException(status_code=400, detail="App credentials not found for connection")

    # Decrypt app credentials
    app_key = decrypt_token(connection.encrypted_app_key)
    app_secret = decrypt_token(connection.encrypted_app_secret)

    # Exchange code for tokens using user's app credentials
    try:
        tokens = await SaxoOAuthService.exchange_code_for_tokens(
            request.code, app_key, app_secret
        )
    except Exception as e:
        raise HTTPException(
            status_code=400, detail=f"Failed to exchange authorization code: {str(e)}"
        )

    # Update connection with tokens
    connection.encrypted_access_token = encrypt_token(tokens["access_token"])
    connection.encrypted_refresh_token = encrypt_token(tokens["refresh_token"])
    connection.access_token_expires_at = SaxoOAuthService.calculate_expiry(
        tokens.get("expires_in", 1200)
    )
    connection.refresh_token_expires_at = SaxoOAuthService.calculate_expiry(
        tokens.get("refresh_token_expires_in", 2400)
    )
    db.commit()

    # Get account info
    api = SaxoApiService(db, connection)
    try:
        accounts_data = await api.get_accounts()
    except SaxoApiError as e:
        raise HTTPException(
            status_code=400, detail=f"Failed to fetch account info: {e.message}"
        )

    accounts = accounts_data.get("Data", [])
    if not accounts:
        raise HTTPException(status_code=400, detail="No accounts found in Saxo response")

    # Use first account
    first_account = accounts[0]
    account_key = first_account.get("AccountKey")
    client_key = first_account.get("ClientKey")
    account_id = first_account.get("AccountId", "")

    # Check if this is a trial/sim account
    try:
        is_trial = await api.is_trial_account(account_key)
    except SaxoApiError as e:
        raise HTTPException(
            status_code=400, detail=f"Failed to check account type: {e.message}"
        )

    if is_trial:
        # Delete the pending connection since we can't use it
        db.delete(connection)
        db.commit()
        raise HTTPException(
            status_code=400,
            detail="Les comptes de simulation ne sont pas pris en charge. Veuillez utiliser un compte Live.",
        )

    # Update connection with account info and activate it
    connection.account_key = account_key
    connection.client_key = client_key
    connection.display_name = account_id or "Saxo Bank"
    connection.is_active = True
    connection.last_error = None
    connection.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(connection)

    return connection


@router.post("/{connection_id}/link-portfolio", response_model=PortfolioBrokerLinkResponse)
async def link_portfolio(
    connection_id: int,
    request: LinkPortfolioRequest,
    user: CurrentUser,
    db: DbSession,
):
    """Link a portfolio to a broker connection for sync."""
    # Verify connection ownership
    connection = (
        db.query(BrokerConnection)
        .filter(
            BrokerConnection.id == connection_id,
            BrokerConnection.user_id == user.id,
        )
        .first()
    )
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")

    # Verify portfolio ownership
    portfolio = (
        db.query(Portfolio)
        .filter(
            Portfolio.id == request.portfolio_id,
            Portfolio.user_id == user.id,
        )
        .first()
    )
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    # Check if portfolio is already linked
    existing_link = (
        db.query(PortfolioBrokerLink)
        .filter(PortfolioBrokerLink.portfolio_id == request.portfolio_id)
        .first()
    )
    if existing_link:
        raise HTTPException(
            status_code=400, detail="Ce portfolio est deja lie a une connexion courtier"
        )

    # Create link
    link = PortfolioBrokerLink(
        portfolio_id=request.portfolio_id,
        broker_connection_id=connection_id,
        broker_account_id=request.broker_account_id,
        auto_sync_enabled=request.auto_sync_enabled,
    )
    db.add(link)
    db.commit()
    db.refresh(link)

    return link


@router.delete("/{connection_id}/link-portfolio/{portfolio_id}", status_code=status.HTTP_204_NO_CONTENT)
async def unlink_portfolio(
    connection_id: int,
    portfolio_id: int,
    user: CurrentUser,
    db: DbSession,
):
    """Unlink a portfolio from a broker connection."""
    # Verify connection ownership
    connection = (
        db.query(BrokerConnection)
        .filter(
            BrokerConnection.id == connection_id,
            BrokerConnection.user_id == user.id,
        )
        .first()
    )
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")

    # Find and delete link
    link = (
        db.query(PortfolioBrokerLink)
        .filter(
            PortfolioBrokerLink.broker_connection_id == connection_id,
            PortfolioBrokerLink.portfolio_id == portfolio_id,
        )
        .first()
    )
    if not link:
        raise HTTPException(status_code=404, detail="Link not found")

    db.delete(link)
    db.commit()


@router.get("/{connection_id}/linked-portfolios", response_model=list[PortfolioBrokerLinkResponse])
async def get_linked_portfolios(
    connection_id: int,
    user: CurrentUser,
    db: DbSession,
):
    """Get all portfolios linked to a broker connection."""
    # Verify connection ownership
    connection = (
        db.query(BrokerConnection)
        .filter(
            BrokerConnection.id == connection_id,
            BrokerConnection.user_id == user.id,
        )
        .first()
    )
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")

    return connection.linked_portfolios


@router.get("/{connection_id}/accounts", response_model=list[BrokerAccountResponse])
async def get_broker_accounts(
    connection_id: int,
    user: CurrentUser,
    db: DbSession,
):
    """
    Get available accounts from the broker for selection.

    Returns list of accounts with information about which are already linked.
    """
    # Verify connection ownership and get connection
    connection = (
        db.query(BrokerConnection)
        .filter(
            BrokerConnection.id == connection_id,
            BrokerConnection.user_id == user.id,
        )
        .first()
    )
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")

    if not connection.is_active:
        raise HTTPException(status_code=400, detail="Connection is not active")

    # Get accounts from Saxo API
    api = SaxoApiService(db, connection)
    try:
        accounts_data = await api.get_accounts()
    except SaxoApiError as e:
        raise HTTPException(
            status_code=400, detail=f"Failed to fetch accounts: {e.message}"
        )

    accounts = accounts_data.get("Data", [])

    # Get existing links for this connection
    existing_links = {
        link.broker_account_id: link
        for link in connection.linked_portfolios
    }

    result = []
    for account in accounts:
        account_key = account.get("AccountKey", "")
        account_id = account.get("AccountId", "")
        currency = account.get("Currency", "EUR")

        # Check if already linked
        link = existing_links.get(account_key)
        is_linked = link is not None
        linked_portfolio_id = link.portfolio_id if link else None

        result.append(
            BrokerAccountResponse(
                account_key=account_key,
                account_id=account_id,
                display_name=account_id or account_key,
                currency=currency,
                is_linked=is_linked,
                linked_portfolio_id=linked_portfolio_id,
            )
        )

    return result


@router.post("/{connection_id}/import-accounts", response_model=list[ImportedPortfolioResponse])
async def import_accounts(
    connection_id: int,
    request: ImportAccountsRequest,
    user: CurrentUser,
    db: DbSession,
):
    """
    Import selected broker accounts as portfolios and sync their transactions.

    For each selected account:
    1. Creates a new Portfolio
    2. Creates a PortfolioBrokerLink
    3. Syncs transactions from the broker
    """
    # Verify connection ownership
    connection = (
        db.query(BrokerConnection)
        .filter(
            BrokerConnection.id == connection_id,
            BrokerConnection.user_id == user.id,
        )
        .first()
    )
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")

    if not connection.is_active:
        raise HTTPException(status_code=400, detail="Connection is not active")

    api = SaxoApiService(db, connection)
    results = []

    for account_req in request.accounts:
        # Check if account is already linked
        existing_link = (
            db.query(PortfolioBrokerLink)
            .filter(
                PortfolioBrokerLink.broker_connection_id == connection_id,
                PortfolioBrokerLink.broker_account_id == account_req.account_key,
            )
            .first()
        )

        if existing_link:
            # Account already linked, skip
            continue

        # Create portfolio
        portfolio = Portfolio(
            user_id=user.id,
            name=account_req.name,
            broker="Saxo Bank",
            account_type=account_req.account_type,
            currency=account_req.currency,
        )
        db.add(portfolio)
        db.flush()

        # Create broker link
        link = PortfolioBrokerLink(
            portfolio_id=portfolio.id,
            broker_connection_id=connection_id,
            broker_account_id=account_req.account_key,
            auto_sync_enabled=True,
        )
        db.add(link)
        db.flush()

        # Sync transactions
        sync_service = SaxoSyncService(db, api)
        sync_result = await sync_service.sync_portfolio(portfolio, link)

        db.commit()

        results.append(
            ImportedPortfolioResponse(
                portfolio_id=portfolio.id,
                portfolio_name=portfolio.name,
                broker_account_id=account_req.account_id,
                link_id=link.id,
                transactions_imported=sync_result.synced_count,
                transactions_skipped=sync_result.skipped_count,
            )
        )

    return results


@router.post(
    "/{connection_id}/portfolios/{portfolio_id}/sync",
    response_model=SyncResultResponse,
)
async def sync_portfolio(
    connection_id: int,
    portfolio_id: int,
    user: CurrentUser,
    db: DbSession,
):
    """
    Manually trigger a sync for a linked portfolio.

    Fetches new transactions since the last sync.
    """
    # Verify connection ownership
    connection = (
        db.query(BrokerConnection)
        .filter(
            BrokerConnection.id == connection_id,
            BrokerConnection.user_id == user.id,
        )
        .first()
    )
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")

    if not connection.is_active:
        raise HTTPException(status_code=400, detail="Connection is not active")

    # Find the link
    link = (
        db.query(PortfolioBrokerLink)
        .filter(
            PortfolioBrokerLink.broker_connection_id == connection_id,
            PortfolioBrokerLink.portfolio_id == portfolio_id,
        )
        .first()
    )
    if not link:
        raise HTTPException(status_code=404, detail="Portfolio not linked to this connection")

    # Get portfolio
    portfolio = (
        db.query(Portfolio)
        .filter(
            Portfolio.id == portfolio_id,
            Portfolio.user_id == user.id,
        )
        .first()
    )
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    # Determine from_date for incremental sync
    from_date = link.last_sync_at.date() if link.last_sync_at else None

    # Sync transactions
    api = SaxoApiService(db, connection)
    sync_service = SaxoSyncService(db, api)
    sync_result = await sync_service.sync_portfolio(portfolio, link, from_date)

    db.commit()

    return SyncResultResponse(
        portfolio_id=portfolio.id,
        portfolio_name=portfolio.name,
        synced_count=sync_result.synced_count,
        skipped_count=sync_result.skipped_count,
        error_count=sync_result.error_count,
        errors=sync_result.errors,
    )
