from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


# Esquemas de entrada (Requests)
class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=30, description="Nombre de usuario único")
    email: EmailStr = Field(..., description="Correo electrónico válido")
    password: str = Field(..., min_length=6, max_length=100, description="Contraseña segura")
    driver_name: Optional[str] = Field(None, min_length=2, max_length=30, description="Apodo callejero del piloto")


class UserLogin(BaseModel):
    username: str = Field(..., description="Nombre de usuario o correo")
    password: str = Field(..., description="Contraseña")


# Esquemas de salida (Responses)
class PlayerProfileResponse(BaseModel):
    driver_name: str
    cash: int
    rep: int
    races_won: int
    races_lost: int
    current_car_id: Optional[int] = None

    class Config:
        from_attributes = True


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    is_active: bool
    created_at: datetime
    profile: Optional[PlayerProfileResponse] = None

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    success: bool = True
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class StandardResponse(BaseModel):
    success: bool
    message: str
    data: Optional[dict] = None
