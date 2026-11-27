from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc, asc
from typing import List

from backend.app.db.session import get_db
from backend.app.models.user import User, PlayerProfile
from backend.app.models.game import Boss, UserBossProgress, RaceRecord, Car, UserCar
from backend.app.schemas.game import RaceFinishRequest, RaceFinishResponse, LeaderboardEntry
from backend.app.api.deps import get_current_user

router = APIRouter(prefix="/race", tags=["Telemetría de Carreras & Leaderboard"])


@router.post("/finish", response_model=RaceFinishResponse)
def finish_race(
    req: RaceFinishRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Registra el resultado de una carrera en la base de datos real SQLite.
    Acredita efectivo y reputación, valida derrota de jefes de la Blacklist y otorga Pink Slips.
    """
    profile = current_user.profile
    if not profile:
        raise HTTPException(status_code=400, detail={"success": False, "error": "Perfil de piloto no encontrado"})

    boss = None
    is_first_boss_defeat = False
    pink_slip_car_name = None

    if req.boss_id:
        boss = db.query(Boss).filter(Boss.id == req.boss_id).first()
        if not boss:
            raise HTTPException(status_code=404, detail={"success": False, "error": "Jefe no encontrado en el sindicato"})

        if profile.rep < boss.rep_required:
            raise HTTPException(status_code=400, detail={"success": False, "error": "Reputación insuficiente para desafiar a este jefe"})

    # Cálculo de recompensas
    if req.won:
        profile.races_won += 1
        if boss:
            cash_earned = boss.cash_reward
            rep_earned = boss.rep_reward
            
            # Registrar progreso del jefe
            progress = db.query(UserBossProgress).filter(
                UserBossProgress.user_id == current_user.id,
                UserBossProgress.boss_id == boss.id
            ).first()

            if not progress:
                progress = UserBossProgress(
                    user_id=current_user.id,
                    boss_id=boss.id,
                    defeated=True,
                    best_time=req.time_seconds,
                    beaten_at=datetime.now(timezone.utc)
                )
                db.add(progress)
                is_first_boss_defeat = True
            else:
                if not progress.defeated:
                    is_first_boss_defeat = True
                progress.defeated = True
                if progress.best_time is None or req.time_seconds < progress.best_time:
                    progress.best_time = req.time_seconds
                progress.beaten_at = datetime.now(timezone.utc)

            # Si es la primera vez que derrota a este jefe, ¡gana el Pink Slip (auto del jefe)!
            if is_first_boss_defeat:
                boss_car_model = db.query(Car).filter(Car.id == boss.id).first()
                if boss_car_model:
                    pink_slip_car = UserCar(
                        user_id=current_user.id,
                        car_id=boss_car_model.id,
                        engine_level=min(5, boss.rank + 1),
                        turbo_level=min(5, boss.rank + 1),
                        nitro_level=min(5, boss.rank + 1),
                        handling_level=min(5, boss.rank + 1),
                        color=boss.vehicle_color,
                        underglow="#ff007f",
                        is_active=False
                    )
                    db.add(pink_slip_car)
                    pink_slip_car_name = f"{boss_car_model.name} (Edición Blacklist #{boss.rank})"

            message = f"¡VICTORIA! Derrotaste a {boss.name} (#{boss.rank})."
            if is_first_boss_defeat:
                message += f" ¡Obtuviste su auto por Pink Slip: {pink_slip_car_name}!"
        else:
            # Carrera callejera libre
            cash_earned = 1500
            rep_earned = 80
            message = "¡Victoria en la carrera clandestina! Recompensas acreditadas."
    else:
        profile.races_lost += 1
        cash_earned = 300  # Bono de consolación por participación
        rep_earned = 15
        message = "Derrota. Sigue tuneando tu bólido y desafía de nuevo al asfalto."

    # Actualizar perfil del piloto
    profile.cash += cash_earned
    profile.rep += rep_earned

    # Guardar telemetría en tabla de carreras (CERO MOCKS)
    race_record = RaceRecord(
        user_id=current_user.id,
        track_name=req.track_name,
        boss_id=req.boss_id,
        won=req.won,
        time_seconds=req.time_seconds,
        top_speed_kmh=req.top_speed_kmh,
        cash_earned=cash_earned,
        rep_earned=rep_earned
    )
    db.add(race_record)
    db.commit()

    return RaceFinishResponse(
        success=True,
        won=req.won,
        cash_earned=cash_earned,
        rep_earned=rep_earned,
        new_cash=profile.cash,
        new_rep=profile.rep,
        boss_defeated=(boss is not None and req.won),
        pink_slip_car=pink_slip_car_name,
        message=message
    )


@router.get("/leaderboard", response_model=List[LeaderboardEntry])
def get_leaderboard(db: Session = Depends(get_db)):
    """Consulta la tabla global de mejores tiempos y velocidades registradas en el asfalto."""
    records = db.query(RaceRecord, User, PlayerProfile).join(
        User, RaceRecord.user_id == User.id
    ).join(
        PlayerProfile, User.id == PlayerProfile.user_id
    ).filter(
        RaceRecord.won == True
    ).order_by(
        asc(RaceRecord.time_seconds)
    ).limit(20).all()

    entries = []
    for rank, (record, user, profile) in enumerate(records, start=1):
        entries.append(
            LeaderboardEntry(
                rank=rank,
                driver_name=profile.driver_name,
                track_name=record.track_name,
                time_seconds=round(record.time_seconds, 2),
                top_speed_kmh=round(record.top_speed_kmh, 1),
                won=record.won,
                created_at=record.created_at
            )
        )
    return entries
