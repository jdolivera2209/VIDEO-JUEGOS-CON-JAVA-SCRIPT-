# 🏎️ NEON VELOCITY: BLACKLIST SYNDICATE

> **Videojuego de carreras arcade callejero estilo Need for Speed** con estética Cyberpunk/Neon, sistema completo de 5 Jefes de la Blacklist, garage interactivo con mejoras mecánicas (Motor, Turbo, Nitro, Neumáticos), personalización estética (pintura y neón underglow), concesionario de autos nuevos, motor de carreras Canvas pseudo-3D con físicas de derrape, tráfico civil, telemetría y **backend real con SQLite y CERO MOCKS**.

---

## 🚀 Estado del Desarrollo: 100% COMPLETADO (TODAS LAS FASES)

| Fase | Componente | Estado | Detalles de Implementación |
| :--- | :--- | :---: | :--- |
| **FASE 1** | **Setup, Infraestructura y Autenticación** | ✅ **100%** | Backend FastAPI, SQLite con SQLAlchemy (`/data/velocity.db`), JWT criptográfico, Bcrypt, modelos `User` y `PlayerProfile`, endpoints `/register`, `/login`, `/me`. |
| **FASE 2** | **Entidades Core y CRUD Principal** | ✅ **100%** | Modelos relacionales para Autos (`Car`), Garage del Piloto (`UserCar`), Jefes (`Boss`), Progreso de Jefes (`UserBossProgress`) y Carreras (`RaceRecord`). Saldo real y transacciones en BD. |
| **FASE 3** | **Frontend Estilizado: Garage y Tuning** | ✅ **100%** | Interfaz con Tailwind CSS, visor de bólido 2D, paleta de colores y neón underglow en vivo, barra de telemetría calculada dinámicamente y taller de mejoras nivel 1 a 5. |
| **FASE 4** | **Motor de Carreras, Nitro e IA de Jefes** | ✅ **100%** | Motor Canvas Pseudo-3D a 60 FPS con curvas parabólicas, elevaciones, tráfico esquivable, llamas de nitro, audio sintetizado en tiempo real (Web Audio API) y habilidades únicas por jefe. |
| **FASE 5** | **Leaderboards Globales, Pink Slips y Producción** | ✅ **100%** | Entrega del auto del jefe al derrotarlo (Pink Slips), tabla global de récords en SQLite (`/api/race/leaderboard`), suite de pruebas automatizadas y servidor activo en producción local. |

---

## 🕹️ Cómo Jugar

1. Abre tu navegador en: [http://127.0.0.1:8000](http://127.0.0.1:8000)
2. **Registro de Piloto:** Crea tu cuenta o inicia sesión (iniciarás con un auto de cortesía *Apex GT-R Tuner* y **$5,000** en efectivo en la base de datos).
3. **El Garage:** Mejora el motor, turbo, nitro o neumáticos, cambia el color de carrocería y el neón inferior.
4. **The Blacklist:** Desafía a los 5 rivales del sindicato:
   * **#5 "Spike" Jax** — Auto: *Drift RX* (Tira manchas de aceite que te hacen perder el control).
   * **#4 "Vixen" Maya** — Auto: *Venom GT* (Rebufos y aceleraciones sorpresa).
   * **#3 "Grizzly" Boris** — Auto: *Iron Charger* (Embestidas laterales pesadas para sacarte de la pista).
   * **#2 "Pulse" Zion** — Auto: *Electron Apex* (Pulso electromagnético EMP que apaga tu Nitro).
   * **#1 "King Razor" Vance** — Auto: *Shadow Phantom V12* (Nitro infinito y patrullas de bloqueo).
5. **Carrera Rápida:** Si necesitas acumular dinero o reputación para desbloquear a un jefe superior, pulsa **"GAS RÁPIDO"** para competir en el circuito urbano nocturno.

---

## 🎮 Controles de Conducción

* **Acelerar:** `W` o `Flecha Arriba`
* **Frenar / Reversa:** `S` o `Flecha Abajo`
* **Girar / Derrapar:** `A` (Izquierda) / `D` (Derecha) o `Flechas Laterales`
* **Inyección de NITRO:** `Barra Espaciadora` (Space)
* **Controles Móviles:** Botones táctiles interactivos en pantalla (GAS, FRENO, IZQ, DER, NITRO).

---

## 🧪 Pruebas de Integración Automatizadas (100% Pasadas)

```powershell
.\venv\Scripts\python.exe backend/tests/test_auth.py
.\venv\Scripts\python.exe backend/tests/test_game.py
```
Ambas suites comprueban autenticación con JWT, persistencia de dinero, mejoras mecánicas, derrotas de jefes, adquisición de Pink Slips y tabla de récords contra SQLite.
