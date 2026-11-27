from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from backend.app.db.session import get_db
from backend.app.models.user import User, PlayerProfile
from backend.app.models.game import Car, UserCar
from backend.app.schemas.game import (
    CarResponse, UserCarResponse, GarageResponse,
    BuyCarRequest, SelectCarRequest, UpgradeCarRequest, CustomizeCarRequest
)
from backend.app.api.deps import get_current_user

router = APIRouter(prefix="/garage", tags=["Garage & Concesionario"])


def compute_car_stats(uc: UserCar) -> dict:
    """Calcula la telemetría real del auto considerando el nivel de cada mejora mecánica instalada."""
    base = uc.car
    calc_speed = round(base.base_speed + (uc.engine_level - 1) * 16.0, 1)
    calc_accel = round(max(2.2, base.base_accel - (uc.turbo_level - 1) * 0.45), 2)
    calc_handling = round(min(10.0, base.base_handling + (uc.handling_level - 1) * 0.5), 1)
    calc_nitro = round(base.base_nitro + (uc.nitro_level - 1) * 0.22, 2)

    return {
        "id": uc.id,
        "user_id": uc.user_id,
        "car_id": uc.car_id,
        "engine_level": uc.engine_level,
        "turbo_level": uc.turbo_level,
        "nitro_level": uc.nitro_level,
        "handling_level": uc.handling_level,
        "color": uc.color,
        "underglow": uc.underglow,
        "is_active": uc.is_active,
        "car": uc.car,
        "calc_speed": calc_speed,
        "calc_accel": calc_accel,
        "calc_handling": calc_handling,
        "calc_nitro": calc_nitro
    }


def ensure_starter_car(db: Session, user: User) -> UserCar:
    """Garantiza que el piloto tenga asignado su auto inicial (Apex GT-R) en la BD SQLite."""
    user_cars = db.query(UserCar).filter(UserCar.user_id == user.id).all()
    if not user_cars:
        starter_car = db.query(Car).filter(Car.id == 1).first()
        if not starter_car:
            raise HTTPException(status_code=500, detail={"success": False, "error": "Catálogo de autos no inicializado"})

        new_uc = UserCar(
            user_id=user.id,
            car_id=starter_car.id,
            engine_level=1,
            turbo_level=1,
            nitro_level=1,
            handling_level=1,
            color=starter_car.default_color,
            underglow="#00f0ff",
            is_active=True
        )
        db.add(new_uc)
        db.flush()
        if user.profile:
            user.profile.current_car_id = new_uc.id
        db.commit()
        db.refresh(new_uc)
        return new_uc
    
    # Asegurar que al menos uno esté activo
    active = next((c for c in user_cars if c.is_active), None)
    if not active:
        user_cars[0].is_active = True
        if user.profile:
            user.profile.current_car_id = user_cars[0].id
        db.commit()
        return user_cars[0]
    return active


@router.get("", response_model=GarageResponse)
def get_user_garage(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Devuelve la lista de vehículos en el garage del piloto con sus estadísticas reales."""
    ensure_starter_car(db, current_user)
    
    user_cars = db.query(UserCar).filter(UserCar.user_id == current_user.id).all()
    formatted = [compute_car_stats(uc) for uc in user_cars]
    active = next((c for c in formatted if c["is_active"]), (formatted[0] if formatted else None))

    return {
        "success": True,
        "active_car": active,
        "cars": formatted
    }


@router.get("/dealership", response_model=List[CarResponse])
def get_dealership_cars(db: Session = Depends(get_db)):
    """Consulta el catálogo de vehículos en venta en el concesionario."""
    return db.query(Car).order_by(Car.price.asc()).all()


@router.post("/buy")
def buy_car(
    req: BuyCarRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Compra un auto nuevo del concesionario deduciendo saldo real de SQLite."""
    car_model = db.query(Car).filter(Car.id == req.car_id).first()
    if not car_model:
        raise HTTPException(status_code=404, detail={"success": False, "error": "Modelo de auto no encontrado"})

    profile = db.query(PlayerProfile).filter(PlayerProfile.user_id == current_user.id).first()
    if profile.cash < car_model.price:
        raise HTTPException(
            status_code=400,
            detail={"success": False, "error": f"Efectivo insuficiente. Necesitas ${car_model.price:,} y tienes ${profile.cash:,}"}
        )

    # Desactivar auto actual
    db.query(UserCar).filter(UserCar.user_id == current_user.id).update({"is_active": False})

    # Crear auto del usuario
    new_user_car = UserCar(
        user_id=current_user.id,
        car_id=car_model.id,
        engine_level=1,
        turbo_level=1,
        nitro_level=1,
        handling_level=1,
        color=car_model.default_color,
        underglow="#00f0ff",
        is_active=True
    )
    db.add(new_user_car)
    profile.cash -= car_model.price
    db.flush()
    profile.current_car_id = new_user_car.id
    db.commit()

    return {
        "success": True,
        "message": f"¡Compraste con éxito el {car_model.name}!",
        "new_cash": profile.cash,
        "user_car_id": new_user_car.id
    }


@router.post("/select")
def select_car(
    req: SelectCarRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Selecciona un vehículo del garage como auto principal activo."""
    target_car = db.query(UserCar).filter(
        UserCar.id == req.user_car_id,
        UserCar.user_id == current_user.id
    ).first()

    if not target_car:
        raise HTTPException(status_code=404, detail={"success": False, "error": "Auto no encontrado en tu garage"})

    db.query(UserCar).filter(UserCar.user_id == current_user.id).update({"is_active": False})
    target_car.is_active = True
    current_user.profile.current_car_id = target_car.id
    db.commit()

    return {
        "success": True,
        "message": f"{target_car.car.name} establecido como auto principal",
        "active_car_id": target_car.id
    }


UPGRADE_COSTS = {
    1: 1500,  # Mejorar a Nivel 2
    2: 3500,  # Mejorar a Nivel 3
    3: 7500,  # Mejorar a Nivel 4
    4: 15000  # Mejorar a Nivel 5 (Master)
}


@router.post("/upgrade")
def upgrade_car_part(
    req: UpgradeCarRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Mejora una pieza mecánica (Motor, Turbo, Nitro o Manejo) en la base de datos real."""
    user_car = db.query(UserCar).filter(
        UserCar.id == req.user_car_id,
        UserCar.user_id == current_user.id
    ).first()

    if not user_car:
        raise HTTPException(status_code=404, detail={"success": False, "error": "Auto no encontrado en tu garage"})

    part = req.part_type.lower()
    attr_name = f"{part}_level"
    if not hasattr(user_car, attr_name):
        raise HTTPException(status_code=400, detail={"success": False, "error": "Pieza mecánica inválida"})

    current_level = getattr(user_car, attr_name)
    if current_level >= 5:
        raise HTTPException(status_code=400, detail={"success": False, "error": "Esta pieza ya alcanzó el nivel máximo (Nivel 5)"})

    cost = UPGRADE_COSTS[current_level]
    profile = current_user.profile

    if profile.cash < cost:
        raise HTTPException(
            status_code=400,
            detail={"success": False, "error": f"Fondos insuficientes para tunear. Requiere ${cost:,} y tienes ${profile.cash:,}"}
        )

    profile.cash -= cost
    setattr(user_car, attr_name, current_level + 1)
    db.commit()
    db.refresh(user_car)

    new_stats = compute_car_stats(user_car)

    return {
        "success": True,
        "message": f"¡Mejora de {part.upper()} completada a Nivel {current_level + 1}!",
        "part": part,
        "new_level": current_level + 1,
        "cost": cost,
        "remaining_cash": profile.cash,
        "updated_car": new_stats
    }


@router.post("/customize")
def customize_car(
    req: CustomizeCarRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Personaliza la pintura y el neón underglow del vehículo."""
    user_car = db.query(UserCar).filter(
        UserCar.id == req.user_car_id,
        UserCar.user_id == current_user.id
    ).first()

    if not user_car:
        raise HTTPException(status_code=404, detail={"success": False, "error": "Auto no encontrado en tu garage"})

    user_car.color = req.color
    user_car.underglow = req.underglow
    db.commit()

    return {
        "success": True,
        "message": "Personalización estética guardada con éxito",
        "color": user_car.color,
        "underglow": user_car.underglow
    }
