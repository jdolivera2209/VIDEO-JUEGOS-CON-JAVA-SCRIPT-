from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import or_

from backend.app.db.session import get_db
from backend.app.models.user import User, PlayerProfile
from backend.app.schemas.user import UserRegister, UserLogin, TokenResponse, UserResponse
from backend.app.core.security import verify_password, get_password_hash, create_access_token
from backend.app.api.deps import get_current_user

router = APIRouter(prefix="/auth", tags=["Autenticación"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(user_in: UserRegister, db: Session = Depends(get_db)):
    """
    Registra a un nuevo piloto callejero en la base de datos real SQLite.
    Crea automáticamente su perfil de jugador con $5,000 en efectivo inicial y 0 de reputación.
    """
    # 1. Verificar si el usuario o email ya existen
    existing_user = db.query(User).filter(
        or_(User.username == user_in.username, User.email == user_in.email)
    ).first()

    if existing_user:
        if existing_user.username == user_in.username:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"success": False, "error": "El nombre de piloto ya está en uso en el sindicato"}
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"success": False, "error": "El correo electrónico ya se encuentra registrado"}
            )

    # 2. Hashear la contraseña con bcrypt real
    hashed_pwd = get_password_hash(user_in.password)

    # 3. Crear entidad User
    new_user = User(
        username=user_in.username,
        email=user_in.email,
        hashed_password=hashed_pwd,
        is_active=True
    )
    db.add(new_user)
    db.flush()  # Obtener el ID asignado por la BD

    # 4. Crear entidad PlayerProfile (CERO MOCKS, datos reales en tabla relacional)
    pilot_alias = user_in.driver_name.strip() if user_in.driver_name else user_in.username
    new_profile = PlayerProfile(
        user_id=new_user.id,
        driver_name=pilot_alias,
        cash=5000,
        rep=0,
        races_won=0,
        races_lost=0
    )
    db.add(new_profile)
    db.commit()
    db.refresh(new_user)

    # 5. Generar token de acceso JWT firmado
    access_token = create_access_token(subject=new_user.id)

    return TokenResponse(
        success=True,
        access_token=access_token,
        token_type="bearer",
        user=new_user
    )


@router.post("/login", response_model=TokenResponse)
def login(credentials: UserLogin, db: Session = Depends(get_db)):
    """
    Autentica las credenciales del piloto y devuelve un token JWT real.
    Permite iniciar sesión tanto con username como con email.
    """
    user = db.query(User).filter(
        or_(User.username == credentials.username, User.email == credentials.username)
    ).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"success": False, "error": "Credenciales inválidas: Piloto no registrado"}
        )

    if not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"success": False, "error": "Credenciales inválidas: Contraseña incorrecta"}
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"success": False, "error": "Esta cuenta de piloto ha sido suspendida"}
        )

    access_token = create_access_token(subject=user.id)

    return TokenResponse(
        success=True,
        access_token=access_token,
        token_type="bearer",
        user=user
    )


@router.get("/me", response_model=UserResponse)
def get_current_driver(current_user: User = Depends(get_current_user)):
    """
    Ruta protegida por JWT. Devuelve la información del usuario autenticado y su perfil de piloto.
    """
    return current_user
