from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from backend.app.db.session import Base


class Car(Base):
    """Catálogo general de autos disponibles en el concesionario clandestino."""
    __tablename__ = "cars"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(80), nullable=False, unique=True)
    category = Column(String(30), nullable=False)  # Tuner, Muscle, Super, Hyper
    base_speed = Column(Float, nullable=False)     # Velocidad punta base (km/h)
    base_accel = Column(Float, nullable=False)     # Aceleración (segundos 0-100)
    base_handling = Column(Float, nullable=False)  # Agilidad de giro (1.0 - 10.0)
    base_nitro = Column(Float, nullable=False)     # Potencia base de Nitro (1.0 - 2.0)
    price = Column(Integer, nullable=False)        # Precio en efectivo ($)
    description = Column(Text, nullable=True)
    default_color = Column(String(20), default="#00f0ff")

    user_cars = relationship("UserCar", back_populates="car", cascade="all, delete-orphan")


class UserCar(Base):
    """Autos comprados y personalizados por cada piloto en su garage real."""
    __tablename__ = "user_cars"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    car_id = Column(Integer, ForeignKey("cars.id", ondelete="CASCADE"), nullable=False)
    
    # Niveles de mejora mecánica (1 al 5)
    engine_level = Column(Integer, default=1, nullable=False)    # Aumenta velocidad máxima
    turbo_level = Column(Integer, default=1, nullable=False)     # Mejora aceleración
    nitro_level = Column(Integer, default=1, nullable=False)     # Aumenta duración y boost de nitro
    handling_level = Column(Integer, default=1, nullable=False)  # Mejora tracción y derrape
    
    # Personalización visual
    color = Column(String(20), default="#00f0ff", nullable=False)
    underglow = Column(String(20), default="#00f0ff", nullable=False)
    is_active = Column(Boolean, default=False, nullable=False)
    acquired_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="garage")
    car = relationship("Car", back_populates="user_cars")


class Boss(Base):
    """Los 5 rivales legendarios de la Blacklist."""
    __tablename__ = "bosses"

    id = Column(Integer, primary_key=True, index=True)
    rank = Column(Integer, unique=True, nullable=False)       # 5 (Spike) al 1 (Razor)
    name = Column(String(80), nullable=False)
    alias = Column(String(50), nullable=False)
    vehicle_name = Column(String(80), nullable=False)
    vehicle_color = Column(String(20), default="#ff007f", nullable=False)
    difficulty = Column(Float, default=1.0, nullable=False)  # Multiplicador de IA
    rep_required = Column(Integer, nullable=False)            # REP mínima para desafiar
    cash_reward = Column(Integer, nullable=False)             # Recompensa al vencerlo
    rep_reward = Column(Integer, nullable=False)
    boss_perk = Column(String(40), nullable=False)           # oil_spill, draft_dash, ram_slam, emp_blast, infinite_nitro
    quote = Column(String(200), nullable=False)
    bio = Column(Text, nullable=False)

    progress = relationship("UserBossProgress", back_populates="boss", cascade="all, delete-orphan")


class UserBossProgress(Base):
    """Registro del estado de derrota de cada jefe por piloto."""
    __tablename__ = "user_boss_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    boss_id = Column(Integer, ForeignKey("bosses.id", ondelete="CASCADE"), nullable=False)
    defeated = Column(Boolean, default=False, nullable=False)
    best_time = Column(Float, nullable=True)
    beaten_at = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="boss_progress")
    boss = relationship("Boss", back_populates="progress")


class RaceRecord(Base):
    """Telemetría y resultados persistidos de carreras en base de datos SQLite."""
    __tablename__ = "race_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    track_name = Column(String(80), nullable=False)
    boss_id = Column(Integer, ForeignKey("bosses.id", ondelete="SET NULL"), nullable=True)
    won = Column(Boolean, nullable=False)
    time_seconds = Column(Float, nullable=False)
    top_speed_kmh = Column(Float, nullable=False)
    cash_earned = Column(Integer, default=0, nullable=False)
    rep_earned = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="race_history")
