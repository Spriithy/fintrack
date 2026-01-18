"""Saxo Bank OAuth service for handling authentication flows."""

from datetime import datetime, timedelta
from urllib.parse import urlencode
import httpx

from app.config import get_settings


class SaxoOAuthService:
    """Handles Saxo Bank OAuth Authorization Code flow with user-specific credentials."""

    @classmethod
    def get_auth_endpoint(cls) -> str:
        """Get the OAuth authorization endpoint."""
        settings = get_settings()
        return f"{settings.saxo_auth_url}/authorize"

    @classmethod
    def get_token_endpoint(cls) -> str:
        """Get the OAuth token endpoint."""
        settings = get_settings()
        return f"{settings.saxo_auth_url}/token"

    @classmethod
    def get_redirect_uri(cls) -> str:
        """Get the OAuth redirect URI."""
        settings = get_settings()
        return settings.saxo_redirect_uri

    @classmethod
    def get_authorization_url(cls, app_key: str, state: str) -> str:
        """
        Generate the OAuth authorization URL for user redirect.

        Args:
            app_key: User's Saxo app key (client_id)
            state: CSRF protection state parameter (should be verified on callback)

        Returns:
            Full authorization URL to redirect the user to
        """
        params = {
            "client_id": app_key,
            "response_type": "code",
            "redirect_uri": cls.get_redirect_uri(),
            "state": state,
        }
        return f"{cls.get_auth_endpoint()}?{urlencode(params)}"

    @classmethod
    async def exchange_code_for_tokens(cls, code: str, app_key: str, app_secret: str) -> dict:
        """
        Exchange authorization code for access and refresh tokens.

        Args:
            code: Authorization code from OAuth callback
            app_key: User's Saxo app key (client_id)
            app_secret: User's Saxo app secret (client_secret)

        Returns:
            Token response containing access_token, refresh_token, and expiry info
        """
        async with httpx.AsyncClient() as client:
            response = await client.post(
                cls.get_token_endpoint(),
                data={
                    "grant_type": "authorization_code",
                    "code": code,
                    "redirect_uri": cls.get_redirect_uri(),
                    "client_id": app_key,
                    "client_secret": app_secret,
                },
                headers={"Content-Type": "application/x-www-form-urlencoded"},
            )
            response.raise_for_status()
            return response.json()

    @classmethod
    async def refresh_tokens(cls, refresh_token: str, app_key: str, app_secret: str) -> dict:
        """
        Refresh expired access token using refresh token.

        Args:
            refresh_token: Valid refresh token
            app_key: User's Saxo app key (client_id)
            app_secret: User's Saxo app secret (client_secret)

        Returns:
            New token response with fresh access_token and refresh_token
        """
        async with httpx.AsyncClient() as client:
            response = await client.post(
                cls.get_token_endpoint(),
                data={
                    "grant_type": "refresh_token",
                    "refresh_token": refresh_token,
                    "client_id": app_key,
                    "client_secret": app_secret,
                },
                headers={"Content-Type": "application/x-www-form-urlencoded"},
            )
            response.raise_for_status()
            return response.json()

    @classmethod
    def calculate_expiry(cls, expires_in: int) -> datetime:
        """
        Calculate token expiry timestamp from seconds.

        Args:
            expires_in: Token lifetime in seconds

        Returns:
            Datetime when the token expires
        """
        return datetime.utcnow() + timedelta(seconds=expires_in)
