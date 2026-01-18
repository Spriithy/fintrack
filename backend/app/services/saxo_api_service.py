"""Saxo Bank API client with automatic token refresh."""

from datetime import datetime, timedelta, date
from typing import Any
import httpx

from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import BrokerConnection
from app.utils.encryption import decrypt_token, encrypt_token
from app.services.saxo_oauth_service import SaxoOAuthService


class SaxoApiError(Exception):
    """Exception raised for Saxo API errors."""

    def __init__(self, message: str, status_code: int | None = None):
        self.message = message
        self.status_code = status_code
        super().__init__(self.message)


class SaxoApiService:
    """
    Client for Saxo Bank OpenAPI with automatic token management.

    Handles token refresh transparently before API calls.
    """

    def __init__(self, db: Session, connection: BrokerConnection):
        """
        Initialize the API service.

        Args:
            db: Database session for token updates
            connection: BrokerConnection with stored OAuth tokens
        """
        self.db = db
        self.connection = connection
        self.settings = get_settings()

    async def _ensure_valid_token(self) -> str:
        """
        Ensure we have a valid access token, refreshing if needed.

        Returns:
            Valid access token

        Raises:
            SaxoApiError: If refresh token is expired (user must re-authenticate)
        """
        now = datetime.utcnow()

        # Check if access token is still valid (with 1-minute buffer)
        if (
            self.connection.access_token_expires_at
            and self.connection.access_token_expires_at > now + timedelta(minutes=1)
        ):
            return decrypt_token(self.connection.encrypted_access_token)

        # Check if refresh token is still valid
        if (
            not self.connection.refresh_token_expires_at
            or self.connection.refresh_token_expires_at <= now
        ):
            self.connection.is_active = False
            self.connection.last_error = "Refresh token expired. Please reconnect your Saxo account."
            self.db.commit()
            raise SaxoApiError("Refresh token expired", status_code=401)

        # Refresh the tokens using stored app credentials
        try:
            refresh_token = decrypt_token(self.connection.encrypted_refresh_token)
            app_key = decrypt_token(self.connection.encrypted_app_key)
            app_secret = decrypt_token(self.connection.encrypted_app_secret)
            tokens = await SaxoOAuthService.refresh_tokens(refresh_token, app_key, app_secret)

            # Update stored tokens
            self.connection.encrypted_access_token = encrypt_token(tokens["access_token"])
            self.connection.encrypted_refresh_token = encrypt_token(tokens["refresh_token"])
            self.connection.access_token_expires_at = SaxoOAuthService.calculate_expiry(
                tokens.get("expires_in", 1200)  # Default 20 min
            )
            self.connection.refresh_token_expires_at = SaxoOAuthService.calculate_expiry(
                tokens.get("refresh_token_expires_in", 2400)  # Default 40 min
            )
            self.connection.last_error = None
            self.db.commit()

            return tokens["access_token"]

        except httpx.HTTPStatusError as e:
            self.connection.is_active = False
            self.connection.last_error = f"Token refresh failed: {e.response.status_code}"
            self.db.commit()
            raise SaxoApiError(f"Token refresh failed: {e.response.text}", status_code=e.response.status_code)

    async def _request(
        self,
        method: str,
        endpoint: str,
        params: dict[str, Any] | None = None,
        json_data: dict[str, Any] | None = None,
    ) -> dict:
        """
        Make authenticated request to Saxo API.

        Args:
            method: HTTP method (GET, POST, etc.)
            endpoint: API endpoint path (e.g., "/port/v1/accounts/me")
            params: Query parameters
            json_data: JSON body for POST/PUT requests

        Returns:
            JSON response from API
        """
        token = await self._ensure_valid_token()

        async with httpx.AsyncClient() as client:
            response = await client.request(
                method,
                f"{self.settings.saxo_api_base_url}{endpoint}",
                headers={"Authorization": f"Bearer {token}"},
                params=params,
                json=json_data,
                timeout=30.0,
            )

            if response.status_code >= 400:
                error_detail = response.text
                try:
                    error_json = response.json()
                    error_detail = error_json.get("ErrorInfo", {}).get("Message", error_detail)
                except Exception:
                    pass
                raise SaxoApiError(error_detail, status_code=response.status_code)

            return response.json()

    async def get_accounts(self) -> dict:
        """
        Get all accounts for the authenticated user.

        Returns:
            Account list response with Data array
        """
        return await self._request("GET", "/port/v1/accounts/me")

    async def get_account_details(self, account_key: str) -> dict:
        """
        Get detailed information about a specific account.

        Args:
            account_key: Saxo account key

        Returns:
            Account details including IsTrialAccount flag
        """
        return await self._request("GET", f"/port/v1/accounts/{account_key}")

    async def is_trial_account(self, account_key: str) -> bool:
        """
        Check if an account is a trial/simulation account.

        This is the "cheap" way to detect Sim vs Live accounts.

        Args:
            account_key: Saxo account key

        Returns:
            True if this is a trial/sim account, False for live
        """
        details = await self.get_account_details(account_key)
        return details.get("IsTrialAccount", False)

    async def get_client_info(self) -> dict:
        """
        Get client information for the authenticated user.

        Returns:
            Client details including ClientKey
        """
        return await self._request("GET", "/port/v1/clients/me")

    async def get_positions(self, client_key: str) -> dict:
        """
        Get current positions for a client.

        Args:
            client_key: Saxo client key

        Returns:
            Positions data
        """
        return await self._request("GET", f"/port/v1/positions", params={"ClientKey": client_key})

    async def get_balances(self, account_key: str) -> dict:
        """
        Get account balances.

        Args:
            account_key: Saxo account key

        Returns:
            Balance information
        """
        return await self._request("GET", f"/port/v1/balances", params={"AccountKey": account_key})

    async def get_trade_history(
        self,
        account_key: str,
        from_date: date | None = None,
        to_date: date | None = None,
    ) -> dict:
        """
        Fetch executed trades from Saxo /cs/v1/reports/trades endpoint.

        Args:
            account_key: Saxo account key
            from_date: Start date for the report (defaults to 5 years ago)
            to_date: End date for the report (defaults to today)

        Returns:
            Trade history data with Data array
        """
        # ClientKey is required in the path, AccountKey is an optional query filter
        client_key = self.connection.client_key
        if not client_key:
            raise SaxoApiError("Client key not available", status_code=400)

        # Saxo API requires FromDate and ToDate
        if not to_date:
            to_date = date.today()
        if not from_date:
            # Default to 5 years of history for initial sync
            from_date = date(to_date.year - 5, to_date.month, to_date.day)

        params: dict[str, Any] = {
            "AccountKey": account_key,
            "FromDate": from_date.isoformat(),
            "ToDate": to_date.isoformat(),
        }
        return await self._request("GET", f"/cs/v1/reports/trades/{client_key}", params=params)

    async def get_closed_positions(self, account_key: str) -> dict:
        """
        Fetch closed positions for P/L history.

        Args:
            account_key: Saxo account key

        Returns:
            Closed positions data
        """
        return await self._request(
            "GET", "/port/v1/closedpositions", params={"AccountKey": account_key}
        )

    async def get_bookings(
        self,
        account_key: str,
        from_date: date | None = None,
        to_date: date | None = None,
    ) -> dict:
        """
        Fetch all bookings (including deposits/withdrawals) from the bookings report.

        Args:
            account_key: Saxo account key
            from_date: Start date for the report (defaults to 5 years ago)
            to_date: End date for the report (defaults to today)

        Returns:
            Bookings data with Data array
        """
        # ClientKey is required in the path, AccountKey is an optional query filter
        client_key = self.connection.client_key
        if not client_key:
            raise SaxoApiError("Client key not available", status_code=400)

        # Saxo API requires FromDate and ToDate
        if not to_date:
            to_date = date.today()
        if not from_date:
            from_date = date(to_date.year - 5, to_date.month, to_date.day)

        params: dict[str, Any] = {
            "AccountKey": account_key,
            "FromDate": from_date.isoformat(),
            "ToDate": to_date.isoformat(),
        }
        return await self._request("GET", f"/cs/v1/reports/bookings/{client_key}", params=params)

    async def get_corporate_actions(
        self,
        account_key: str,
        from_date: date | None = None,
        to_date: date | None = None,
    ) -> dict:
        """
        Fetch corporate actions (dividends, splits, etc.).

        Args:
            account_key: Saxo account key
            from_date: Start date for the report (defaults to 5 years ago)
            to_date: End date for the report (defaults to today)

        Returns:
            Corporate actions data
        """
        # ClientKey is required in the path, AccountKey is an optional query filter
        client_key = self.connection.client_key
        if not client_key:
            raise SaxoApiError("Client key not available", status_code=400)

        # Saxo API requires FromDate and ToDate
        if not to_date:
            to_date = date.today()
        if not from_date:
            from_date = date(to_date.year - 5, to_date.month, to_date.day)

        params: dict[str, Any] = {
            "AccountKey": account_key,
            "FromDate": from_date.isoformat(),
            "ToDate": to_date.isoformat(),
        }
        return await self._request("GET", f"/cs/v1/reports/corporateActions/{client_key}", params=params)

    async def get_instrument_details(self, uic: int, asset_type: str) -> dict:
        """
        Get instrument details for a specific UIC and asset type.

        Args:
            uic: Saxo Unique Instrument Code
            asset_type: Saxo asset type (Stock, Etf, Bond, etc.)

        Returns:
            Instrument details including Symbol, Description, Currency
        """
        return await self._request(
            "GET",
            f"/ref/v1/instruments/details/{uic}/{asset_type}",
        )
