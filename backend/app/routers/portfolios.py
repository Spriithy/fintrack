from datetime import datetime
from fastapi import APIRouter, HTTPException, Query, status

from app.models import Portfolio
from app.schemas import PortfolioCreate, PortfolioUpdate, PortfolioResponse
from app.schemas.portfolio_summary import PortfolioSummary, DividendSummaryResponse
from app.services import PortfolioCalculator
from app.dependencies import CurrentUser, DbSession

router = APIRouter(prefix="/api/portfolios", tags=["portfolios"])


@router.get("", response_model=list[PortfolioResponse])
async def list_portfolios(current_user: CurrentUser, db: DbSession):
    return db.query(Portfolio).filter(Portfolio.user_id == current_user.id).all()


@router.post("", response_model=PortfolioResponse, status_code=status.HTTP_201_CREATED)
async def create_portfolio(
    portfolio_data: PortfolioCreate,
    current_user: CurrentUser,
    db: DbSession,
):
    portfolio = Portfolio(**portfolio_data.model_dump(), user_id=current_user.id)
    db.add(portfolio)
    db.commit()
    db.refresh(portfolio)
    return portfolio


@router.get("/{portfolio_id}", response_model=PortfolioResponse)
async def get_portfolio(portfolio_id: int, current_user: CurrentUser, db: DbSession):
    portfolio = db.query(Portfolio).filter(
        Portfolio.id == portfolio_id,
        Portfolio.user_id == current_user.id,
    ).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")
    return portfolio


@router.put("/{portfolio_id}", response_model=PortfolioResponse)
async def update_portfolio(
    portfolio_id: int,
    portfolio_data: PortfolioUpdate,
    current_user: CurrentUser,
    db: DbSession,
):
    portfolio = db.query(Portfolio).filter(
        Portfolio.id == portfolio_id,
        Portfolio.user_id == current_user.id,
    ).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    update_data = portfolio_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(portfolio, key, value)

    db.commit()
    db.refresh(portfolio)
    return portfolio


@router.delete("/{portfolio_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_portfolio(portfolio_id: int, current_user: CurrentUser, db: DbSession):
    portfolio = db.query(Portfolio).filter(
        Portfolio.id == portfolio_id,
        Portfolio.user_id == current_user.id,
    ).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    db.delete(portfolio)
    db.commit()


@router.get("/{portfolio_id}/summary", response_model=PortfolioSummary)
async def get_portfolio_summary(
    portfolio_id: int,
    current_user: CurrentUser,
    db: DbSession,
):
    """Get portfolio summary with positions, cash balance, and metrics."""
    portfolio = db.query(Portfolio).filter(
        Portfolio.id == portfolio_id,
        Portfolio.user_id == current_user.id,
    ).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    calculator = PortfolioCalculator(db, portfolio_id, portfolio.currency)
    return calculator.compute_summary()


@router.get("/{portfolio_id}/dividends/monthly", response_model=DividendSummaryResponse)
async def get_monthly_dividends(
    portfolio_id: int,
    current_user: CurrentUser,
    db: DbSession,
    year: int | None = Query(None, description="Year to filter by. Defaults to current year."),
):
    """Get monthly dividend breakdown by asset for a portfolio."""
    portfolio = db.query(Portfolio).filter(
        Portfolio.id == portfolio_id,
        Portfolio.user_id == current_user.id,
    ).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    if year is None:
        year = datetime.now().year

    calculator = PortfolioCalculator(db, portfolio_id, portfolio.currency)
    return calculator.compute_monthly_dividends(year)
