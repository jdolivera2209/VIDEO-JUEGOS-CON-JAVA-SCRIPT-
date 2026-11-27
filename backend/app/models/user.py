from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from backend.app.db.session import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    # Relación uno-a-uno con el perfil del piloto
    profile = relationship("PlayerProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")

    # Relaciones del juego
    garage = relationship("UserCar", back_populates="user", cascade="all, delete-orphan")
    boss_progress = relationship("UserBossProgress", back_populates="user", cascade="all, delete-orphan")
    race_history = relationship("RaceRecord", back_populates="user", cascade="all, delete-orphan")


class PlayerProfile(Base):
    __tablename__ = "player_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    driver_name = Column(String(50), nullable=False)
    cash = Column(Integer, default=5000, nullable=False)  # Saldo inicial para comprar o tunear autos
    rep = Column(Integer, default=0, nullable=False)      # Reputación clandestina para desafiar a la Blacklist
    races_won = Column(Integer, default=0, nullable=False)
    races_lost = Column(Integer, default=0, nullable=False)
    current_car_id = Column(Integer, nullable=True)       # ID del UserCar seleccionado actualmente

    user = relationship("User", back_populates="profile")
