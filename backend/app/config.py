from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    app_name: str = "Investment Tracker"
    debug: bool = False

    # Database
    database_url: str = "sqlite:///./investment_tracker.db"

    # Auth
    secret_key: str = "change-me-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 525600  # 1 year - effectively "until manual logout"

    # CORS
    allowed_origins: str = "http://localhost:5173"

    # File Upload
    max_upload_size: int = 10485760  # 10MB
    allowed_extensions: str = ".csv,.xlsx,.xls"

    # Token encryption (Fernet key for encrypting OAuth tokens at rest)
    # Generate with: from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())
    token_encryption_key: str = ""

    # Saxo API configuration (Live environment only)
    saxo_app_key: str = ""
    saxo_app_secret: str = ""
    saxo_redirect_uri: str = "http://localhost:5173/settings/broker/saxo/callback"
    saxo_api_base_url: str = "https://gateway.saxobank.com/openapi"
    saxo_auth_url: str = "https://live.logonvalidation.net"

    model_config = {"env_file": ".env", "extra": "ignore"}

    @property
    def allowed_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(",")]

    @property
    def allowed_extensions_list(self) -> list[str]:
        return [ext.strip() for ext in self.allowed_extensions.split(",")]


@lru_cache
def get_settings() -> Settings:
    return Settings()
