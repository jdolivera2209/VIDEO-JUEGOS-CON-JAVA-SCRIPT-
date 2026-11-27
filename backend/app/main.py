import os
from pathlib import Path
from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, FileResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.app.core.config import settings
from backend.app.db.session import engine, SessionLocal
from backend.app.db.base import Base
from backend.app.db.init_db import seed_game_data
from backend.app.api.routes import auth, garage, blacklist, race

# Inicializar tablas reales en la base de datos SQLite
Base.metadata.create_all(bind=engine)

# Sembrar catálogo de autos y los 5 rivales de la Blacklist
db = SessionLocal()
seed_game_data(db)
db.close()

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Backend oficial de carreras callejeras y sindicato de jefes estilo Need for Speed",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configuración de CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Manejador de errores de validación de esquemas (Pydantic)
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = exc.errors()
    first_error = errors[0]["msg"] if errors else "Error de validación en la solicitud"
    field = ".".join(str(loc) for loc in errors[0].get("loc", [])) if errors else "body"
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "success": False,
            "error": f"Dato inválido en '{field}': {first_error}"
        }
    )


# Registrar routers bajo /api
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(garage.router, prefix=settings.API_V1_STR)
app.include_router(blacklist.router, prefix=settings.API_V1_STR)
app.include_router(race.router, prefix=settings.API_V1_STR)

# Servir archivos estáticos del frontend
BASE_DIR = Path(__file__).resolve().parent.parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"

if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR / "static")), name="static")

    @app.get("/", include_in_schema=False)
    async def serve_index():
        return FileResponse(FRONTEND_DIR / "index.html")


@app.get("/api/health", tags=["Salud"])
def health_check():
    return {
        "success": True,
        "status": "online",
        "service": settings.PROJECT_NAME,
        "database": "sqlite_connected"
    }
