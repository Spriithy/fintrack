from fastapi import APIRouter, HTTPException, Query, status

from app.models import Asset
from app.schemas import AssetCreate, AssetUpdate, AssetResponse
from app.dependencies import CurrentUser, DbSession

router = APIRouter(prefix="/api/assets", tags=["assets"])


@router.get("", response_model=list[AssetResponse])
async def list_assets(
    db: DbSession,
    _current_user: CurrentUser,  # Just to ensure authenticated
    asset_type: str | None = Query(None),
    search: str | None = Query(None),
):
    query = db.query(Asset)

    if asset_type:
        query = query.filter(Asset.asset_type == asset_type)
    if search:
        query = query.filter(
            (Asset.symbol.ilike(f"%{search}%")) |
            (Asset.name.ilike(f"%{search}%")) |
            (Asset.isin.ilike(f"%{search}%"))
        )

    return query.order_by(Asset.symbol).all()


@router.post("", response_model=AssetResponse, status_code=status.HTTP_201_CREATED)
async def create_asset(
    asset_data: AssetCreate,
    db: DbSession,
    _current_user: CurrentUser,
):
    # Check if asset with same symbol and exchange already exists
    existing = db.query(Asset).filter(
        Asset.symbol == asset_data.symbol,
        Asset.exchange == asset_data.exchange,
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Asset with this symbol and exchange already exists")

    asset = Asset(**asset_data.model_dump())
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return asset


@router.get("/{asset_id}", response_model=AssetResponse)
async def get_asset(asset_id: int, db: DbSession, _current_user: CurrentUser):
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    return asset


@router.put("/{asset_id}", response_model=AssetResponse)
async def update_asset(
    asset_id: int,
    asset_data: AssetUpdate,
    db: DbSession,
    _current_user: CurrentUser,
):
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    update_data = asset_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(asset, key, value)

    db.commit()
    db.refresh(asset)
    return asset


@router.delete("/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_asset(asset_id: int, db: DbSession, _current_user: CurrentUser):
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    db.delete(asset)
    db.commit()
