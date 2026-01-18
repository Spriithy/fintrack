"""Token encryption utilities using Fernet symmetric encryption."""

from cryptography.fernet import Fernet

from app.config import get_settings


def get_fernet() -> Fernet:
    """Get Fernet instance for token encryption."""
    settings = get_settings()
    if not settings.token_encryption_key:
        raise ValueError(
            "TOKEN_ENCRYPTION_KEY not configured. "
            "Generate one with: python -c 'from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())'"
        )
    return Fernet(settings.token_encryption_key.encode())


def encrypt_token(token: str) -> str:
    """Encrypt a token for secure database storage."""
    return get_fernet().encrypt(token.encode()).decode()


def decrypt_token(encrypted: str) -> str:
    """Decrypt a token from database storage."""
    return get_fernet().decrypt(encrypted.encode()).decode()
