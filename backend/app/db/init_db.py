from sqlalchemy.orm import Session
from backend.app.models.game import Car, Boss


def seed_game_data(db: Session):
    """Siembra los vehículos del concesionario y los 5 jefes de la Blacklist en SQLite (CERO MOCKS)."""
    
    # 1. Sembrar Autos Base si la tabla está vacía
    if db.query(Car).count() == 0:
        default_cars = [
            Car(
                id=1,
                name="Apex GT-R Tuner",
                category="Tuner",
                base_speed=230.0,
                base_accel=5.5,
                base_handling=8.0,
                base_nitro=1.3,
                price=0,  # Auto de cortesía inicial
                description="Equilibrado, excelente tracción y agilidad en curvas cerradas. El compañero ideal para iniciar en las calles.",
                default_color="#00f0ff"
            ),
            Car(
                id=2,
                name="Venom V8 Muscle",
                category="Muscle",
                base_speed=258.0,
                base_accel=4.8,
                base_handling=6.8,
                base_nitro=1.45,
                price=8500,
                description="Puro poder americano. Impresionante aceleración en rectas y sonido atronador.",
                default_color="#ff5500"
            ),
            Car(
                id=3,
                name="Phantom R-Spec",
                category="Super",
                base_speed=285.0,
                base_accel=4.0,
                base_handling=8.6,
                base_nitro=1.65,
                price=22000,
                description="Aerodinámica de fibra de carbono. Velocidad punta demoledora y estabilidad suprema.",
                default_color="#9d00ff"
            ),
            Car(
                id=4,
                name="Vortex Hyperion",
                category="Hyper",
                base_speed=320.0,
                base_accel=3.2,
                base_handling=9.2,
                base_nitro=1.85,
                price=45000,
                description="Ingeniería aeroespacial con tracción integral y aceleración casi instantánea.",
                default_color="#fcee0a"
            ),
            Car(
                id=5,
                name="Shadow Phantom V12",
                category="Blacklist Prototype",
                base_speed=350.0,
                base_accel=2.7,
                base_handling=9.7,
                base_nitro=2.1,
                price=90000,
                description="El prototipo definitivo de Razor. Capaz de romper la barrera del sonido en la autopista.",
                default_color="#ff007f"
            ),
        ]
        db.add_all(default_cars)
        db.commit()

    # 2. Sembrar los 5 Jefes de la Blacklist si la tabla está vacía
    if db.query(Boss).count() == 0:
        default_bosses = [
            Boss(
                id=1,
                rank=5,
                name="Spike Jax",
                alias="El Rey del Derrape",
                vehicle_name="Drift RX Tuner",
                vehicle_color="#00f0ff",
                difficulty=1.0,
                rep_required=0,  # Desbloqueado desde el inicio
                cash_reward=3500,
                rep_reward=150,
                boss_perk="oil_spill",
                quote="¡Cuidado con las curvas o terminarás contra el muro, novato!",
                bio="Veterano de los muelles industriales. Suele dejar manchas de aceite resbaladizas en el asfalto que te hacen perder el control."
            ),
            Boss(
                id=2,
                rank=4,
                name="Vixen Maya",
                alias="La Reina de la Autopista",
                vehicle_name="Venom GT Super",
                vehicle_color="#fcee0a",
                difficulty=1.25,
                rep_required=150,
                cash_reward=7500,
                rep_reward=300,
                boss_perk="draft_dash",
                quote="Pestañeas un segundo y ya estaré un kilómetro adelante.",
                bio="Especialista en rebufos agresivos a 280 km/h que le otorgan aceleraciones sorpresa en plena recta."
            ),
            Boss(
                id=3,
                rank=3,
                name="Grizzly Boris",
                alias="El Demoledor",
                vehicle_name="Iron Charger Muscle",
                vehicle_color="#ff5500",
                difficulty=1.5,
                rep_required=450,
                cash_reward=14000,
                rep_reward=550,
                boss_perk="ram_slam",
                quote="Mi auto pesa dos toneladas. Si te pones a mi lado, serás chatarra.",
                bio="Conductor brutal que intentará embestirte contra las barandas y coches civiles si te atreves a emparejarte con él."
            ),
            Boss(
                id=4,
                rank=2,
                name="Pulse Zion",
                alias="El Fantasma Cibernético",
                vehicle_name="Electron Apex Hypercar",
                vehicle_color="#9d00ff",
                difficulty=1.8,
                rep_required=900,
                cash_reward=28000,
                rep_reward=900,
                boss_perk="emp_blast",
                quote="Toda tu telemetría se apagará antes de la última curva.",
                bio="Ingeniero renegado que carga un generador EMP de pulso electromagnético que desactiva temporalmente tu Nitro."
            ),
            Boss(
                id=5,
                rank=1,
                name="King Razor Vance",
                alias="El Invicto de la Blacklist",
                vehicle_name="Shadow Phantom V12",
                vehicle_color="#ff007f",
                difficulty=2.15,
                rep_required=1600,
                cash_reward=70000,
                rep_reward=2500,
                boss_perk="infinite_nitro",
                quote="Bienvenido a mi ciudad. Prepárate para perder hasta tu auto.",
                bio="Líder indiscutible del sindicato de carreras. Cuenta con inyección de Nitro casi ilimitada y patrullas policiales bloqueando carriles."
            )
        ]
        db.add_all(default_bosses)
        db.commit()
