from datetime import date
from fastapi import APIRouter, HTTPException, Query, status

from app.models import Portfolio, Transaction
from app.schemas import TransactionCreate, TransactionUpdate, TransactionResponse
from app.dependencies import CurrentUser, DbSession

router = APIRouter(prefix="/api/transactions", tags=["transactions"])


@router.get("", response_model=list[TransactionResponse])
async def list_transactions(
    current_user: CurrentUser,
    db: DbSession,
    portfolio_id: int | None = Query(None),
    type: str | None = Query(None),
    from_date: date | None = Query(None, alias="from"),
    to_date: date | None = Query(None, alias="to"),
):
    query = (
        db.query(Transaction)
        .join(Portfolio)
        .filter(Portfolio.user_id == current_user.id)
    )

    if portfolio_id:
        query = query.filter(Transaction.portfolio_id == portfolio_id)
    if type:
        query = query.filter(Transaction.type == type)
    if from_date:
        query = query.filter(Transaction.date >= from_date)
    if to_date:
        query = query.filter(Transaction.date <= to_date)

    return query.order_by(Transaction.date.desc()).all()


@router.post("", response_model=TransactionResponse, status_code=status.HTTP_201_CREATED)
async def create_transaction(
    transaction_data: TransactionCreate,
    current_user: CurrentUser,
    db: DbSession,
):
    portfolio = db.query(Portfolio).filter(
        Portfolio.id == transaction_data.portfolio_id,
        Portfolio.user_id == current_user.id,
    ).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    transaction = Transaction(**transaction_data.model_dump())
    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    return transaction


@router.post("/bulk", response_model=list[TransactionResponse], status_code=status.HTTP_201_CREATED)
async def bulk_create_transactions(
    transactions_data: list[TransactionCreate],
    current_user: CurrentUser,
    db: DbSession,
):
    portfolio_ids = {t.portfolio_id for t in transactions_data}
    portfolios = db.query(Portfolio).filter(
        Portfolio.id.in_(portfolio_ids),
        Portfolio.user_id == current_user.id,
    ).all()

    if len(portfolios) != len(portfolio_ids):
        raise HTTPException(status_code=404, detail="One or more portfolios not found")

    transactions = [Transaction(**t.model_dump()) for t in transactions_data]
    db.add_all(transactions)
    db.commit()

    for t in transactions:
        db.refresh(t)
    return transactions


@router.get("/{transaction_id}", response_model=TransactionResponse)
async def get_transaction(transaction_id: int, current_user: CurrentUser, db: DbSession):
    transaction = (
        db.query(Transaction)
        .join(Portfolio)
        .filter(Transaction.id == transaction_id, Portfolio.user_id == current_user.id)
        .first()
    )
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return transaction


@router.put("/{transaction_id}", response_model=TransactionResponse)
async def update_transaction(
    transaction_id: int,
    transaction_data: TransactionUpdate,
    current_user: CurrentUser,
    db: DbSession,
):
    transaction = (
        db.query(Transaction)
        .join(Portfolio)
        .filter(Transaction.id == transaction_id, Portfolio.user_id == current_user.id)
        .first()
    )
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")

    update_data = transaction_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(transaction, key, value)

    db.commit()
    db.refresh(transaction)
    return transaction


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_transaction(transaction_id: int, current_user: CurrentUser, db: DbSession):
    transaction = (
        db.query(Transaction)
        .join(Portfolio)
        .filter(Transaction.id == transaction_id, Portfolio.user_id == current_user.id)
        .first()
    )
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")

    db.delete(transaction)
    db.commit()
