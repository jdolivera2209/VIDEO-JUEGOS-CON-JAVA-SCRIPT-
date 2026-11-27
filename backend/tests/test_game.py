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


def test_game_full_system():
    print("\n--- INICIANDO TEST END-TO-END DE FASES 2 A 5 (CERO MOCKS) ---")

    # 1. Registrar un nuevo piloto de prueba
    db = SessionLocal()
    prev = db.query(User).filter(User.username == "racer_pro_test").first()
    if prev:
        db.delete(prev)
        db.commit()
    db.close()

    res_reg = client.post("/api/auth/register", json={
        "username": "racer_pro_test",
        "email": "racer@nfs.com",
        "password": "Password123!",
        "driver_name": "Pro Velocity"
    })
    assert res_reg.status_code == 201, f"Registro fallo: {res_reg.text}"
    token = res_reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    print("[OK] Piloto registrado con exito")

    # 2. Consultar Garage (debe crear automáticamente el auto inicial Apex GT-R)
    res_garage = client.get("/api/garage", headers=headers)
    assert res_garage.status_code == 200, f"Garage fallo: {res_garage.text}"
    garage_data = res_garage.json()
    assert garage_data["success"] is True
    assert len(garage_data["cars"]) >= 1
    active_car = garage_data["active_car"]
    assert active_car is not None
    assert active_car["car"]["name"] == "Apex GT-R Tuner"
    print(f"[OK] Garage verificado: Auto activo '{active_car['car']['name']}' con velocidad calculada {active_car['calc_speed']} km/h")

    # 3. Tunear / Mejorar Motor
    res_upg = client.post("/api/garage/upgrade", headers=headers, json={
        "user_car_id": active_car["id"],
        "part_type": "engine"
    })
    assert res_upg.status_code == 200, f"Upgrade fallo: {res_upg.text}"
    upg_data = res_upg.json()
    assert upg_data["new_level"] == 2
    print(f"[OK] Mejora de motor completada a Nivel 2. Nuevo saldo en SQLite: ${upg_data['remaining_cash']}")

    # 4. Consultar Blacklist de Jefes
    res_bl = client.get("/api/blacklist", headers=headers)
    assert res_bl.status_code == 200, f"Blacklist fallo: {res_bl.text}"
    bl_data = res_bl.json()
    assert len(bl_data["bosses"]) == 5
    boss_spike = next(b for b in bl_data["bosses"] if b["rank"] == 5)
    assert boss_spike["is_unlocked"] is True
    print(f"[OK] Blacklist verificada: 5 rivales cargados. Jefe inicial desbloqueado: {boss_spike['name']}")

    # 5. Registrar Victoria contra Jefe #5 (Spike Jax)
    res_race = client.post("/api/race/finish", headers=headers, json={
        "track_name": "Industrial Docks Circuit",
        "boss_id": boss_spike["id"],
        "won": True,
        "time_seconds": 45.8,
        "top_speed_kmh": 272.5
    })
    assert res_race.status_code == 200, f"Race finish fallo: {res_race.text}"
    race_data = res_race.json()
    assert race_data["won"] is True
    assert race_data["boss_defeated"] is True
    print(f"[OK] Carrera contra Jefe #5 ganada: ${race_data['cash_earned']} + {race_data['rep_earned']} REP acreditados en SQLite")

    # 6. Consultar Leaderboard
    res_lead = client.get("/api/race/leaderboard")
    assert res_lead.status_code == 200, f"Leaderboard fallo: {res_lead.text}"
    lead_entries = res_lead.json()
    assert len(lead_entries) >= 1
    assert lead_entries[0]["driver_name"] == "Pro Velocity"
    print(f"[OK] Leaderboard verificado: Record en {lead_entries[0]['time_seconds']}s por {lead_entries[0]['driver_name']}")

    print("\n>>> TODOS LOS TESTS DE FASES 2 A 5 PASARON AL 100% (CERO MOCKS) <<<")


if __name__ == "__main__":
    test_game_full_system()
