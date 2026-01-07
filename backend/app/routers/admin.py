"""Admin router for database management operations."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import CurrentUser
from app.models import User, Portfolio, Asset, AssetEvent, Transaction

router = APIRouter(prefix="/api/admin", tags=["admin"])


class DatabaseStats(BaseModel):
    """Database statistics."""
    users: int
    portfolios: int
    assets: int
    asset_events: int
    transactions: int


class CleanupResult(BaseModel):
    """Result of database cleanup operation."""
    deleted_transactions: int
    deleted_asset_events: int
    deleted_assets: int
    deleted_portfolios: int


@router.get("/stats", response_model=DatabaseStats)
async def get_database_stats(
    current_user: CurrentUser,
    db: Session = Depends(get_db),
) -> DatabaseStats:
    """Get counts of all database tables."""
    return DatabaseStats(
        users=db.query(User).count(),
        portfolios=db.query(Portfolio).count(),
        assets=db.query(Asset).count(),
        asset_events=db.query(AssetEvent).count(),
        transactions=db.query(Transaction).count(),
    )


@router.delete("/cleanup", response_model=CleanupResult)
async def cleanup_database(
    current_user: CurrentUser,
    db: Session = Depends(get_db),
) -> CleanupResult:
    """
    Delete all data except users.

    Deletes in order to respect foreign key constraints:
    1. Transactions (references portfolios and assets)
    2. Asset events (references assets)
    3. Assets
    4. Portfolios (references users)
    """
    # Count before deletion
    tx_count = db.query(Transaction).count()
    event_count = db.query(AssetEvent).count()
    asset_count = db.query(Asset).count()
    portfolio_count = db.query(Portfolio).count()

    # Delete in order (respecting FK constraints)
    db.query(Transaction).delete()
    db.query(AssetEvent).delete()
    db.query(Asset).delete()
    db.query(Portfolio).delete()

    db.commit()

    return CleanupResult(
        deleted_transactions=tx_count,
        deleted_asset_events=event_count,
        deleted_assets=asset_count,
        deleted_portfolios=portfolio_count,
    )
