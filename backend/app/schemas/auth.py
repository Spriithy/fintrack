from datetime import datetime
from pydantic import BaseModel, EmailStr


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    username: str | None = None


class UserCreate(BaseModel):
    username: str
    email: EmailStr | None = None
    password: str


class UserResponse(BaseModel):
    id: int
    username: str
    email: str | None
    created_at: datetime

    model_config = {"from_attributes": True}
