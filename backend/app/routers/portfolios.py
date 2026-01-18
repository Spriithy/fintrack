from fastapi import APIRouter, HTTPException, Query, UploadFile, File, status

from app.models import Portfolio
from app.schemas import (
    PortfolioCreate,
    PortfolioUpdate,
    PortfolioResponse,
    ImportResultResponse,
    ImportResultItemResponse,
    PreviewResultResponse,
    PreviewItemResponse,
)
from app.schemas.portfolio_summary import PortfolioSummary, DividendSummaryResponse, CostsSummaryResponse
from app.services import PortfolioCalculator
from app.services.import_service import IBKRImportService
from app.services.saxo_import_service import SaxoImportService
from app.dependencies import CurrentUser, DbSession

router = APIRouter(prefix="/api/portfolios", tags=["portfolios"])

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB


async def validate_and_read_file(
    file: UploadFile,
    allowed_extensions: tuple[str, ...],
    extension_error: str,
) -> bytes:
    """Validate file type/size and return content."""
    if not file.filename or not file.filename.lower().endswith(allowed_extensions):
        raise HTTPException(status_code=400, detail=extension_error)
    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large (max 10MB)")
    return content


def build_import_response(result) -> ImportResultResponse:
    """Build ImportResultResponse from service result."""
    return ImportResultResponse(
        total_rows=result.total_rows,
        success_count=result.success_count,
        error_count=result.error_count,
        skipped_count=result.skipped_count,
        items=[ImportResultItemResponse.model_validate(item, from_attributes=True) for item in result.items],
        created_assets=result.created_assets,
        created_transaction_ids=result.created_transaction_ids,
    )


def build_preview_response(result) -> PreviewResultResponse:
    """Build PreviewResultResponse from service result."""
    return PreviewResultResponse(
        total_rows=result.total_rows,
        items=[PreviewItemResponse.model_validate(item, from_attributes=True) for item in result.items],
        new_assets=result.new_assets,
        errors=result.errors,
    )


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
    year: int | None = Query(None, description="Year to filter by. Only used when period='year'."),
    period: str = Query("year", description="Period type: 'year', 'last_12_months', or 'all_time'."),
    smoothing: str = Query("none", description="Smoothing: 'none' or 'ttm' (trailing twelve months)."),
):
    """Get monthly dividend breakdown for a portfolio."""
    portfolio = db.query(Portfolio).filter(
        Portfolio.id == portfolio_id,
        Portfolio.user_id == current_user.id,
    ).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    if period not in ("year", "last_12_months", "all_time"):
        raise HTTPException(status_code=400, detail="Invalid period. Must be 'year', 'last_12_months', or 'all_time'.")
    if smoothing not in ("none", "ttm"):
        raise HTTPException(status_code=400, detail="Invalid smoothing. Must be 'none' or 'ttm'.")

    calculator = PortfolioCalculator(db, portfolio_id, portfolio.currency)
    return calculator.compute_monthly_dividends(year=year, period=period, smoothing=smoothing)


@router.get("/{portfolio_id}/costs", response_model=CostsSummaryResponse)
async def get_portfolio_costs(
    portfolio_id: int,
    current_user: CurrentUser,
    db: DbSession,
    period: str = Query("all_time", description="Period: 'all_time' or 'ttm' (trailing twelve months)."),
):
    """Get costs breakdown (fees and taxes) for a portfolio."""
    portfolio = db.query(Portfolio).filter(
        Portfolio.id == portfolio_id,
        Portfolio.user_id == current_user.id,
    ).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    if period not in ("all_time", "ttm"):
        raise HTTPException(status_code=400, detail="Invalid period. Must be 'all_time' or 'ttm'.")

    calculator = PortfolioCalculator(db, portfolio_id, portfolio.currency)
    return calculator.compute_costs(period=period)


@router.post("/{portfolio_id}/import/ibkr", response_model=ImportResultResponse)
async def import_ibkr_csv(
    portfolio_id: int,
    current_user: CurrentUser,
    db: DbSession,
    file: UploadFile = File(...),
):
    """
    Import Interactive Brokers activity statement CSV.

    Parses trades, dividends, deposits/withdrawals, and interest.
    Creates assets automatically for unknown symbols.
    Merges withholding tax into dividend transactions.
    """
    content = await validate_and_read_file(file, (".csv",), "File must be a CSV")
    try:
        service = IBKRImportService(db, portfolio_id, current_user.id)
        return build_import_response(service.import_file(content))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Import failed: {str(e)}")


@router.post("/{portfolio_id}/import/ibkr/preview", response_model=PreviewResultResponse)
async def preview_ibkr_csv(
    portfolio_id: int,
    current_user: CurrentUser,
    db: DbSession,
    file: UploadFile = File(...),
):
    """
    Preview Interactive Brokers activity statement CSV (dry run).

    Parses the file and returns what would be imported without committing.
    Use this to verify the parser before actually importing.
    """
    content = await validate_and_read_file(file, (".csv",), "File must be a CSV")
    try:
        service = IBKRImportService(db, portfolio_id, current_user.id)
        return build_preview_response(service.preview_file(content))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Preview failed: {str(e)}")

@router.post("/{portfolio_id}/import/saxo", response_model=ImportResultResponse)
async def import_saxo_xlsx(
    portfolio_id: int,
    current_user: CurrentUser,
    db: DbSession,
    file: UploadFile = File(...),
):
    """
    Import Saxo Bank activity report XLSX.

    Parses trades, transfers, dividends, deposits/withdrawals, and fees.
    Creates assets automatically for unknown symbols.
    """
    content = await validate_and_read_file(
        file, (".xlsx", ".xls"), "File must be an Excel file (XLSX or XLS)"
    )
    try:
        service = SaxoImportService(db, portfolio_id, current_user.id)
        return build_import_response(service.import_file(content))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Import failed: {str(e)}")


@router.post("/{portfolio_id}/import/saxo/preview", response_model=PreviewResultResponse)
async def preview_saxo_xlsx(
    portfolio_id: int,
    current_user: CurrentUser,
    db: DbSession,
    file: UploadFile = File(...),
):
    """
    Preview Saxo Bank activity report XLSX (dry run).

    Parses the file and returns what would be imported without committing.
    Use this to verify the parser before actually importing.
    """
    content = await validate_and_read_file(
        file, (".xlsx", ".xls"), "File must be an Excel file (XLSX or XLS)"
    )
    try:
        service = SaxoImportService(db, portfolio_id, current_user.id)
        return build_preview_response(service.preview_file(content))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Preview failed: {str(e)}")
