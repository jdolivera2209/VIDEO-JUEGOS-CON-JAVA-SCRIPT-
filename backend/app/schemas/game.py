from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


# Catálogo de Autos
class CarResponse(BaseModel):
    id: int
    name: str
    category: str
    base_speed: float
    base_accel: float
    base_handling: float
    base_nitro: float
    price: int
    description: Optional[str] = None
    default_color: str

    class Config:
        from_attributes = True


# Auto en Garage del Piloto con cálculo de stats mejoradas
class UserCarResponse(BaseModel):
    id: int
    user_id: int
    car_id: int
    engine_level: int
    turbo_level: int
    nitro_level: int
    handling_level: int
    color: str
    underglow: str
    is_active: bool
    car: CarResponse
    
    # Telemetría calculada dinámicamente con las piezas instaladas
    calc_speed: float
    calc_accel: float
    calc_handling: float
    calc_nitro: float

    class Config:
        from_attributes = True


class GarageResponse(BaseModel):
    success: bool = True
    active_car: Optional[UserCarResponse] = None
    cars: List[UserCarResponse] = []


# Solicitudes de Garage
class BuyCarRequest(BaseModel):
    car_id: int = Field(..., description="ID del modelo del concesionario")


class SelectCarRequest(BaseModel):
    user_car_id: int = Field(..., description="ID del auto en tu garage")


class UpgradeCarRequest(BaseModel):
    user_car_id: int
    part_type: str = Field(..., description="'engine', 'turbo', 'nitro' o 'handling'")


class CustomizeCarRequest(BaseModel):
    user_car_id: int
    color: str = Field(..., max_length=20)
    underglow: str = Field(..., max_length=20)


# Bosses / Blacklist
class BossResponse(BaseModel):
    id: int
    rank: int
    name: str
    alias: str
    vehicle_name: str
    vehicle_color: str
    difficulty: float
    rep_required: int
    cash_reward: int
    rep_reward: int
    boss_perk: str
    quote: str
    bio: str
    is_unlocked: bool
    is_defeated: bool
    best_time: Optional[float] = None

    class Config:
        from_attributes = True


class BlacklistResponse(BaseModel):
    success: bool = True
    current_rep: int
    bosses: List[BossResponse]


# Carreras y Telemetría
class RaceFinishRequest(BaseModel):
    track_name: str
    boss_id: Optional[int] = None
    won: bool
    time_seconds: float = Field(..., ge=5.0)
    top_speed_kmh: float = Field(..., ge=0.0)


class RaceFinishResponse(BaseModel):
    success: bool
    won: bool
    cash_earned: int
    rep_earned: int
    new_cash: int
    new_rep: int
    boss_defeated: bool
    pink_slip_car: Optional[str] = None
    message: str


class LeaderboardEntry(BaseModel):
    rank: int
    driver_name: str
    track_name: str
    time_seconds: float
    top_speed_kmh: float
    won: bool
    created_at: datetime
