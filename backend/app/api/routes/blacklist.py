from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from backend.app.db.session import get_db
from backend.app.models.user import User
from backend.app.models.game import Boss, UserBossProgress
from backend.app.schemas.game import BlacklistResponse, BossResponse
from backend.app.api.deps import get_current_user

router = APIRouter(prefix="/blacklist", tags=["The Blacklist (Jefes)"])


@router.get("", response_model=BlacklistResponse)
def get_blacklist(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Devuelve los 5 rivales de la Blacklist con su estado de desbloqueo según la REP del jugador."""
    bosses = db.query(Boss).order_by(Boss.rank.desc()).all()  # De #5 a #1
    progress_records = {
        p.boss_id: p for p in db.query(UserBossProgress).filter(UserBossProgress.user_id == current_user.id).all()
    }

    user_rep = current_user.profile.rep if current_user.profile else 0
    formatted_bosses = []

    for b in bosses:
        prog = progress_records.get(b.id)
        is_defeated = prog.defeated if prog else False
        best_time = prog.best_time if prog else None
        is_unlocked = user_rep >= b.rep_required

        formatted_bosses.append(
            BossResponse(
                id=b.id,
                rank=b.rank,
                name=b.name,
                alias=b.alias,
                vehicle_name=b.vehicle_name,
                vehicle_color=b.vehicle_color,
                difficulty=b.difficulty,
                rep_required=b.rep_required,
                cash_reward=b.cash_reward,
                rep_reward=b.rep_reward,
                boss_perk=b.boss_perk,
                quote=b.quote,
                bio=b.bio,
                is_unlocked=is_unlocked,
                is_defeated=is_defeated,
                best_time=best_time
            )
        )

    return {
        "success": True,
        "current_rep": user_rep,
        "bosses": formatted_bosses
    }
