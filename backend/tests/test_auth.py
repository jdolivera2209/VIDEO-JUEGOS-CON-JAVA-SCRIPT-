import sys
from pathlib import Path

# Agregar raíz del proyecto al sys.path
root_dir = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(root_dir))

from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.db.session import SessionLocal
from backend.app.models.user import User

client = TestClient(app)


def test_auth_full_flow():
    print("\n--- INICIANDO TEST END-TO-END DE FASE 1 (CERO MOCKS) ---")

    # 1. Test Health
    res_health = client.get("/api/health")
    assert res_health.status_code == 200, f"Health check falló: {res_health.text}"
    print("[OK] Health check verificado: 200 OK")

    # Limpiar usuario previo de prueba si existe
    db = SessionLocal()
    existing = db.query(User).filter(User.username == "test_pilot_1").first()
    if existing:
        db.delete(existing)
        db.commit()
    db.close()

    # 2. Test Registro
    register_payload = {
        "username": "test_pilot_1",
        "email": "pilot1@underground.com",
        "password": "Password123!",
        "driver_name": "Ghost Driver"
    }
    res_reg = client.post("/api/auth/register", json=register_payload)
    assert res_reg.status_code == 201, f"Registro fallo: {res_reg.text}"
    reg_data = res_reg.json()
    assert reg_data["success"] is True
    assert "access_token" in reg_data
    assert reg_data["user"]["username"] == "test_pilot_1"
    assert reg_data["user"]["profile"]["driver_name"] == "Ghost Driver"
    assert reg_data["user"]["profile"]["cash"] == 5000
    print("[OK] Registro de Piloto verificado: 201 Created (Token JWT generado, saldo $5,000 asignado en SQLite)")

    token = reg_data["access_token"]

    # 3. Test Consulta con Token JWT (/api/auth/me)
    headers = {"Authorization": f"Bearer {token}"}
    res_me = client.get("/api/auth/me", headers=headers)
    assert res_me.status_code == 200, f"Auth /me fallo: {res_me.text}"
    me_data = res_me.json()
    assert me_data["username"] == "test_pilot_1"
    assert me_data["profile"]["cash"] == 5000
    print("[OK] Endpoint protegido /api/auth/me verificado: 200 OK (Token JWT valido y decodificado)")

    # 4. Test Login
    login_payload = {
        "username": "test_pilot_1",
        "password": "Password123!"
    }
    res_login = client.post("/api/auth/login", json=login_payload)
    assert res_login.status_code == 200, f"Login fallo: {res_login.text}"
    login_data = res_login.json()
    assert login_data["success"] is True
    assert "access_token" in login_data
    print("[OK] Login de Piloto verificado: 200 OK (Bcrypt hash verificado y nuevo token JWT emitido)")

    # 5. Test Negativo: Contraseña errónea
    bad_login = {
        "username": "test_pilot_1",
        "password": "WrongPassword999"
    }
    res_bad = client.post("/api/auth/login", json=bad_login)
    assert res_bad.status_code == 401
    bad_json = res_bad.json()
    assert "detail" in bad_json and bad_json["detail"]["success"] is False
    print("[OK] Manejo de error verificado: 401 Unauthorized con formato estandar JSON")

    print("\n>>> TODOS LOS TESTS DE LA FASE 1 PASARON AL 100% (BASE DE DATOS REAL) <<<")


if __name__ == "__main__":
    test_auth_full_flow()
