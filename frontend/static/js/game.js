// Controlador Principal del Juego - NEON VELOCITY
// Gestión de vistas, Garage, Blacklist, Carreras y Sincronización con SQLite (CERO MOCKS)

const GameApp = {
    activeCar: null,
    garageData: null,
    blacklistData: null,
    currentRaceBoss: null,
    raceEngine: null,

    init() {
        const canvas = document.getElementById("race-canvas");
        if (canvas) {
            this.raceEngine = new RaceEngine(canvas, (result) => this.handleRaceFinish(result));
        }

        this.bindNavigation();
        this.bindGarageControls();
        this.bindMobileTouchControls();
    },

    // Gestión de Vistas / Pestañas principales
    switchView(viewId) {
        if (typeof gameAudio !== "undefined") gameAudio.playClick();
        const views = ["view-dashboard", "view-blacklist", "view-garage", "view-leaderboard", "view-race"];
        views.forEach(v => {
            const el = document.getElementById(v);
            if (el) el.classList.add("hidden");
        });

        const target = document.getElementById(viewId);
        if (target) target.classList.remove("hidden");

        // Resaltar botón de navegación
        document.querySelectorAll(".nav-btn").forEach(btn => {
            if (btn.dataset.view === viewId) {
                btn.classList.add("bg-brand-cyan/20", "text-brand-cyan", "border-brand-cyan/40");
            } else {
                btn.classList.remove("bg-brand-cyan/20", "text-brand-cyan", "border-brand-cyan/40");
            }
        });

        if (viewId === "view-garage") this.loadGarage();
        if (viewId === "view-blacklist") this.loadBlacklist();
        if (viewId === "view-leaderboard") this.loadLeaderboard();
    },

    bindNavigation() {
        document.querySelectorAll(".nav-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                const targetView = btn.dataset.view;
                if (targetView) this.switchView(targetView);
            });
        });
    },

    // 1. CARGA Y GESTIÓN DE LA BLACKLIST (JEFES)
    async loadBlacklist() {
        if (!AuthState.token) return;
        const container = document.getElementById("blacklist-cards-container");
        if (!container) return;

        container.innerHTML = `<div class="col-span-full text-center py-12 font-mono text-slate-400 animate-pulse">Sincronizando expedientes de la Blacklist desde la Base de Datos SQLite...</div>`;

        try {
            const res = await fetch("/api/blacklist", {
                headers: { "Authorization": `Bearer ${AuthState.token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail?.error || "Error al cargar la Blacklist");

            this.blacklistData = data;
            this.renderBlacklistCards(data);
        } catch (err) {
            container.innerHTML = `<div class="col-span-full p-4 bg-red-950/40 border border-red-500 rounded text-red-400 font-mono text-xs">${err.message}</div>`;
        }
    },

    renderBlacklistCards(data) {
        const container = document.getElementById("blacklist-cards-container");
        if (!container) return;

        let html = "";
        data.bosses.forEach(boss => {
            const isUnlocked = boss.is_unlocked;
            const isDefeated = boss.is_defeated;
            
            const borderCol = isDefeated ? "border-emerald-500/60" : isUnlocked ? "border-brand-cyan/50" : "border-slate-800";
            const bgBadge = isDefeated ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : isUnlocked ? "bg-brand-cyan/20 text-brand-cyan border-brand-cyan/30" : "bg-slate-800 text-slate-500 border-slate-700";
            const badgeText = isDefeated ? "DERROTADO (PINK SLIP ADQUIRIDO)" : isUnlocked ? "DESBLOQUEADO (LISTO PARA EL RETO)" : `BLOQUEADO (REQUIERE ${boss.rep_required} REP)`;

            html += `
            <div class="glass-panel rounded-2xl p-6 border ${borderCol} relative overflow-hidden transition transform hover:-translate-y-1">
                <div class="flex items-start justify-between">
                    <div>
                        <span class="inline-block px-2.5 py-0.5 rounded text-[10px] font-mono uppercase tracking-widest border ${bgBadge}">
                            ${badgeText}
                        </span>
                        <h4 class="font-race font-black text-xl text-white mt-2">
                            #${boss.rank} ${boss.name}
                        </h4>
                        <p class="text-xs font-mono text-slate-400">"${boss.alias}"</p>
                    </div>
                    <div class="w-12 h-12 rounded-xl flex items-center justify-center font-race font-black text-xl text-black shadow-lg" style="background-color: ${boss.vehicle_color}">
                        #${boss.rank}
                    </div>
                </div>

                <div class="mt-4 space-y-2 text-xs font-mono">
                    <div class="flex justify-between border-b border-slate-800/80 pb-1">
                        <span class="text-slate-400">Auto Insignia:</span>
                        <span class="text-white font-bold">${boss.vehicle_name}</span>
                    </div>
                    <div class="flex justify-between border-b border-slate-800/80 pb-1">
                        <span class="text-slate-400">Habilidad de Jefe:</span>
                        <span class="text-brand-pink font-bold uppercase">${boss.boss_perk.replace('_', ' ')}</span>
                    </div>
                    <div class="flex justify-between border-b border-slate-800/80 pb-1">
                        <span class="text-slate-400">Bolsa de Recompensa:</span>
                        <span class="text-emerald-400 font-bold">$${boss.cash_reward.toLocaleString()} + ${boss.rep_reward} REP</span>
                    </div>
                    ${boss.best_time ? `
                    <div class="flex justify-between pb-1 text-slate-300">
                        <span class="text-slate-400">Tu Mejor Tiempo:</span>
                        <span class="text-brand-cyan font-bold">${boss.best_time}s</span>
                    </div>` : ''}
                </div>

                <p class="text-[11px] text-slate-300 italic mt-3 bg-slate-900/60 p-2.5 rounded border border-slate-800">
                    "${boss.quote}"
                </p>

                <div class="mt-5">
                    ${isUnlocked ? `
                        <button onclick="GameApp.startRaceWithBoss(${boss.id})" class="w-full py-2.5 px-4 rounded font-race font-bold text-xs uppercase tracking-widest bg-gradient-to-r from-brand-cyan to-brand-purple text-black hover:opacity-90 shadow-lg shadow-brand-cyan/20 transition">
                            DESAFIAR AL JEFE #${boss.rank}
                        </button>
                    ` : `
                        <button disabled class="w-full py-2.5 px-4 rounded font-race font-bold text-xs uppercase tracking-widest bg-slate-800/50 text-slate-600 cursor-not-allowed">
                            REQUIERE ${boss.rep_required} REP (TIENES ${data.current_rep})
                        </button>
                    `}
                </div>
            </div>
            `;
        });

        container.innerHTML = html;
    },

    // 2. CARGA Y GESTIÓN DEL GARAGE Y MEJORAS
    async loadGarage() {
        if (!AuthState.token) return;

        try {
            const res = await fetch("/api/garage", {
                headers: { "Authorization": `Bearer ${AuthState.token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail?.error || "Error al cargar el Garage");

            this.garageData = data;
            this.activeCar = data.active_car;
            this.renderGarageView();
            this.loadDealership();
        } catch (err) {
            console.error("Error al cargar garage:", err);
        }
    },

    renderGarageView() {
        if (!this.activeCar) return;

        const car = this.activeCar;
        document.getElementById("garage-car-name").textContent = car.car.name;
        document.getElementById("garage-car-category").textContent = `Categoría: ${car.car.category}`;

        // Barra y estadísticas de telemetría calculada
        document.getElementById("stat-speed-val").textContent = `${car.calc_speed} km/h`;
        document.getElementById("stat-speed-bar").style.width = `${Math.min(100, (car.calc_speed / 360) * 100)}%`;

        document.getElementById("stat-accel-val").textContent = `${car.calc_accel}s (0-100)`;
        document.getElementById("stat-accel-bar").style.width = `${Math.min(100, ((6.0 - car.calc_accel) / 4.0) * 100)}%`;

        document.getElementById("stat-handling-val").textContent = `${car.calc_handling} / 10`;
        document.getElementById("stat-handling-bar").style.width = `${(car.calc_handling / 10) * 100}%`;

        document.getElementById("stat-nitro-val").textContent = `+${Math.round((car.calc_nitro - 1.0) * 100)}% Boost`;
        document.getElementById("stat-nitro-bar").style.width = `${Math.min(100, (car.calc_nitro / 2.2) * 100)}%`;

        // Niveles de piezas mecánicas
        const parts = [
            { id: "engine", level: car.engine_level, name: "Motor" },
            { id: "turbo", level: car.turbo_level, name: "Turbo" },
            { id: "nitro", level: car.nitro_level, name: "Nitro" },
            { id: "handling", level: car.handling_level, name: "Manejo / Neumáticos" }
        ];

        const upgradeContainer = document.getElementById("garage-upgrades-list");
        if (upgradeContainer) {
            upgradeContainer.innerHTML = parts.map(p => {
                const isMax = p.level >= 5;
                const cost = [0, 1500, 3500, 7500, 15000][p.level] || 0;
                return `
                <div class="flex items-center justify-between p-3 bg-slate-900/80 border border-slate-800 rounded-xl">
                    <div>
                        <div class="font-race font-bold text-sm text-white">${p.name}</div>
                        <div class="text-[11px] font-mono text-brand-cyan">Nivel ${p.level} / 5</div>
                    </div>
                    <div>
                        ${isMax ? `
                            <span class="px-3 py-1 bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/40 rounded text-xs font-mono font-bold">NIVEL MÁXIMO</span>
                        ` : `
                            <button onclick="GameApp.upgradePart('${p.id}')" class="px-3 py-1.5 bg-gradient-to-r from-brand-cyan to-brand-purple hover:opacity-90 text-black font-race font-bold text-xs rounded transition shadow">
                                MEJORAR POR $${cost.toLocaleString()}
                            </button>
                        `}
                    </div>
                </div>
                `;
            }).join("");
        }

        // Preview visual del auto en el garage
        const previewCanvas = document.getElementById("car-preview-canvas");
        if (previewCanvas) {
            const ctx = previewCanvas.getContext("2d");
            ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
            this.drawCar2D(ctx, previewCanvas.width / 2, previewCanvas.height / 2 + 10, car.color, car.underglow);
        }

        // Lista de vehículos en propiedad
        const ownedContainer = document.getElementById("owned-cars-list");
        if (ownedContainer && this.garageData) {
            ownedContainer.innerHTML = this.garageData.cars.map(c => `
                <div class="p-3 bg-slate-900/80 border ${c.is_active ? 'border-brand-cyan' : 'border-slate-800'} rounded-xl flex items-center justify-between">
                    <div>
                        <div class="font-race font-bold text-sm text-white">${c.car.name}</div>
                        <div class="text-[10px] font-mono text-slate-400">Vel: ${c.calc_speed} km/h • Nivel Motor: ${c.engine_level}</div>
                    </div>
                    <div>
                        ${c.is_active ? `
                            <span class="px-2 py-1 text-[10px] font-mono bg-brand-cyan/20 text-brand-cyan rounded">ACTIVO</span>
                        ` : `
                            <button onclick="GameApp.selectCar(${c.id})" class="px-2.5 py-1 text-xs font-mono bg-slate-800 hover:bg-slate-700 text-white rounded transition">
                                SELECCIONAR
                            </button>
                        `}
                    </div>
                </div>
            `).join("");
        }
    },

    drawCar2D(ctx, cx, cy, bodyColor, underglowColor) {
        // Resplandor neón
        ctx.shadowColor = underglowColor;
        ctx.shadowBlur = 25;
        ctx.fillStyle = underglowColor;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 30, 85, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Chasis
        ctx.fillStyle = "#0c0e17";
        ctx.beginPath();
        ctx.roundRect(cx - 70, cy - 25, 140, 50, 10);
        ctx.fill();

        // Carrocería deportiva
        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        ctx.moveTo(cx - 60, cy + 20);
        ctx.lineTo(cx - 65, cy - 5);
        ctx.lineTo(cx - 40, cy - 35);
        ctx.lineTo(cx + 40, cy - 35);
        ctx.lineTo(cx + 65, cy - 5);
        ctx.lineTo(cx + 60, cy + 20);
        ctx.closePath();
        ctx.fill();

        // Parabrisas
        ctx.fillStyle = "rgba(10, 20, 35, 0.9)";
        ctx.beginPath();
        ctx.moveTo(cx - 35, cy - 30);
        ctx.lineTo(cx + 35, cy - 30);
        ctx.lineTo(cx + 50, cy - 10);
        ctx.lineTo(cx - 50, cy - 10);
        ctx.closePath();
        ctx.fill();

        // Alerón
        ctx.fillStyle = "#08090d";
        ctx.fillRect(cx - 70, cy - 42, 140, 7);

        // Luces traseras
        ctx.fillStyle = "#ff0033";
        ctx.fillRect(cx - 60, cy - 2, 30, 6);
        ctx.fillRect(cx + 30, cy - 2, 30, 6);
    },

    bindGarageControls() {
        // Color Picker Carrocería
        document.querySelectorAll(".color-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                const color = btn.dataset.color;
                if (color && this.activeCar) {
                    this.updateCustomization(color, this.activeCar.underglow);
                }
            });
        });

        // Color Picker Neón Underglow
        document.querySelectorAll(".underglow-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                const underglow = btn.dataset.color;
                if (underglow && this.activeCar) {
                    this.updateCustomization(this.activeCar.color, underglow);
                }
            });
        });
    },

    async updateCustomization(color, underglow) {
        if (!AuthState.token || !this.activeCar) return;
        try {
            const res = await fetch("/api/garage/customize", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${AuthState.token}`
                },
                body: JSON.stringify({
                    user_car_id: this.activeCar.id,
                    color: color,
                    underglow: underglow
                })
            });
            if (res.ok) {
                this.activeCar.color = color;
                this.activeCar.underglow = underglow;
                this.renderGarageView();
            }
        } catch (e) {}
    },

    async upgradePart(partType) {
        if (!AuthState.token || !this.activeCar) return;
        try {
            const res = await fetch("/api/garage/upgrade", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${AuthState.token}`
                },
                body: JSON.stringify({
                    user_car_id: this.activeCar.id,
                    part_type: partType
                })
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.detail?.error || "Error al realizar la mejora");

            // Actualizar saldo del piloto en pantalla
            if (AuthState.user && AuthState.user.profile) {
                AuthState.user.profile.cash = data.remaining_cash;
                document.getElementById("dash-cash").textContent = `$${data.remaining_cash.toLocaleString()}`;
            }

            this.loadGarage();
        } catch (err) {
            alert(err.message);
        }
    },

    async selectCar(userCarId) {
        if (!AuthState.token) return;
        try {
            const res = await fetch("/api/garage/select", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${AuthState.token}`
                },
                body: JSON.stringify({ user_car_id: userCarId })
            });
            if (res.ok) this.loadGarage();
        } catch (e) {}
    },

    // 3. CONCESIONARIO DE AUTOS NUEVOS
    async loadDealership() {
        const container = document.getElementById("dealership-container");
        if (!container || !AuthState.token) return;

        try {
            const res = await fetch("/api/garage/dealership", {
                headers: { "Authorization": `Bearer ${AuthState.token}` }
            });
            const cars = await res.json();
            const ownedCarIds = this.garageData ? this.garageData.cars.map(c => c.car_id) : [];

            container.innerHTML = cars.map(c => {
                const isOwned = ownedCarIds.includes(c.id);
                return `
                <div class="p-4 bg-slate-900/90 border border-slate-800 rounded-xl flex flex-col justify-between">
                    <div>
                        <div class="flex justify-between items-start">
                            <h5 class="font-race font-bold text-white">${c.name}</h5>
                            <span class="text-xs font-mono text-emerald-400 font-bold">${c.price === 0 ? 'GRATIS' : `$${c.price.toLocaleString()}`}</span>
                        </div>
                        <div class="text-[11px] font-mono text-slate-400 mt-1">${c.category} • Vel. Base: ${c.base_speed} km/h</div>
                        <p class="text-[11px] text-slate-500 mt-2 line-clamp-2">${c.description || ''}</p>
                    </div>
                    <div class="mt-4">
                        ${isOwned ? `
                            <span class="block text-center py-2 text-xs font-mono bg-slate-800 text-slate-400 rounded">YA EN TU GARAGE</span>
                        ` : `
                            <button onclick="GameApp.buyCar(${c.id})" class="w-full py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/40 font-race font-bold text-xs rounded transition">
                                COMPRAR POR $${c.price.toLocaleString()}
                            </button>
                        `}
                    </div>
                </div>
                `;
            }).join("");
        } catch (e) {}
    },

    async buyCar(carId) {
        if (!AuthState.token) return;
        try {
            const res = await fetch("/api/garage/buy", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${AuthState.token}`
                },
                body: JSON.stringify({ car_id: carId })
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.detail?.error || "Error al comprar el auto");

            if (AuthState.user && AuthState.user.profile) {
                AuthState.user.profile.cash = data.new_cash;
                document.getElementById("dash-cash").textContent = `$${data.new_cash.toLocaleString()}`;
            }

            alert(data.message);
            this.loadGarage();
        } catch (err) {
            alert(err.message);
        }
    },

    // 4. INICIO Y CONTROL DE CARRERAS
    startQuickRace() {
        this.currentRaceBoss = null;
        this.launchRace("Circuito Urbano Nocturno", null);
    },

    startRaceWithBoss(bossId) {
        if (!this.blacklistData) return;
        const boss = this.blacklistData.bosses.find(b => b.id === bossId);
        if (!boss) return;
        this.currentRaceBoss = boss;
        this.launchRace(`Duelo Blacklist #${boss.rank}`, boss);
    },

    launchRace(trackName, boss) {
        this.switchView("view-race");
        document.getElementById("race-track-title").textContent = trackName.toUpperCase();
        
        // Iniciar cuenta regresiva 3, 2, 1, ¡GAS!
        const cdOverlay = document.getElementById("race-countdown-overlay");
        const cdText = document.getElementById("countdown-text");
        cdOverlay.classList.remove("hidden");

        let count = 3;
        cdText.textContent = count;
        if (typeof gameAudio !== "undefined") gameAudio.playClick();

        const cdInterval = setInterval(() => {
            count--;
            if (count > 0) {
                cdText.textContent = count;
                if (typeof gameAudio !== "undefined") gameAudio.playClick();
            } else if (count === 0) {
                cdText.textContent = "¡GAS!";
                if (typeof gameAudio !== "undefined") gameAudio.playIgnition();
            } else {
                clearInterval(cdInterval);
                cdOverlay.classList.add("hidden");
                
                // Arrancar motor de carreras
                if (this.raceEngine && this.activeCar) {
                    this.raceEngine.start(this.activeCar, boss);
                }
            }
        }, 800);
    },

    // 5. REGISTRO DEL FIN DE CARRERA (SINCRONIZACIÓN SQLITE)
    async handleRaceFinish(result) {
        const modal = document.getElementById("race-finish-modal");
        const title = document.getElementById("finish-result-title");
        const details = document.getElementById("finish-result-details");
        const rewards = document.getElementById("finish-result-rewards");
        const pinkSlipBadge = document.getElementById("finish-pink-slip");

        pinkSlipBadge.classList.add("hidden");

        if (result.won) {
            title.textContent = "¡VICTORIA EN EL ASFALTO!";
            title.className = "font-race font-black text-3xl text-emerald-400";
        } else {
            title.textContent = "DERROTA EN LA CARRERA";
            title.className = "font-race font-black text-3xl text-red-500";
        }

        details.textContent = `Tiempo Oficial: ${result.time_seconds}s • Velocidad Punta: ${result.top_speed_kmh} km/h`;

        // Sincronizar en tiempo real con la base de datos real SQLite
        try {
            const res = await fetch("/api/race/finish", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${AuthState.token}`
                },
                body: JSON.stringify({
                    track_name: this.currentRaceBoss ? `Blacklist #${this.currentRaceBoss.rank}` : "Circuito Callejero",
                    boss_id: this.currentRaceBoss ? this.currentRaceBoss.id : null,
                    won: result.won,
                    time_seconds: result.time_seconds,
                    top_speed_kmh: result.top_speed_kmh
                })
            });

            const data = await res.json();
            if (res.ok) {
                rewards.textContent = `+ $${data.cash_earned.toLocaleString()} Efectivo • + ${data.rep_earned} REP`;

                // Actualizar estado del piloto
                if (AuthState.user && AuthState.user.profile) {
                    AuthState.user.profile.cash = data.new_cash;
                    AuthState.user.profile.rep = data.new_rep;
                    document.getElementById("dash-cash").textContent = `$${data.new_cash.toLocaleString()}`;
                    document.getElementById("dash-rep").textContent = `${data.new_rep} REP`;
                }

                // Si ganó un Pink Slip
                if (data.pink_slip_car) {
                    pinkSlipBadge.classList.remove("hidden");
                    pinkSlipBadge.textContent = `🏆 ¡PINK SLIP DESBLOQUEADO: ${data.pink_slip_car}!`;
                }
            }
        } catch (e) {
            console.error("Error al registrar fin de carrera:", e);
        }

        modal.classList.remove("hidden");
    },

    closeFinishModal() {
        document.getElementById("race-finish-modal").classList.add("hidden");
        this.switchView("view-dashboard");
        this.loadGarage();
    },

    // 6. LEADERBOARD GLOBAL
    async loadLeaderboard() {
        const tbody = document.getElementById("leaderboard-tbody");
        if (!tbody) return;

        tbody.innerHTML = `<tr><td colspan="5" class="text-center py-6 font-mono text-slate-400">Consultando récords de la base de datos SQLite...</td></tr>`;

        try {
            const res = await fetch("/api/race/leaderboard");
            const data = await res.json();
            if (!res.ok) throw new Error("Error al consultar Leaderboard");

            if (data.length === 0) {
                tbody.innerHTML = `<tr><td colspan="5" class="text-center py-6 font-mono text-slate-400">Aún no hay carreras registradas. ¡Sé el primero en marcar un récord!</td></tr>`;
                return;
            }

            tbody.innerHTML = data.map(item => `
                <tr class="border-b border-slate-800/60 font-mono text-xs hover:bg-slate-900/40">
                    <td class="py-3 px-4 font-race font-bold ${item.rank === 1 ? 'text-amber-400' : item.rank === 2 ? 'text-slate-300' : item.rank === 3 ? 'text-amber-600' : 'text-slate-500'}">
                        #${item.rank}
                    </td>
                    <td class="py-3 px-4 font-bold text-white">${item.driver_name}</td>
                    <td class="py-3 px-4 text-slate-400">${item.track_name}</td>
                    <td class="py-3 px-4 text-brand-cyan font-bold">${item.time_seconds}s</td>
                    <td class="py-3 px-4 text-emerald-400 font-bold">${item.top_speed_kmh} km/h</td>
                </tr>
            `).join("");
        } catch (e) {
            tbody.innerHTML = `<tr><td colspan="5" class="text-center py-6 text-red-400 font-mono text-xs">Error al conectar con SQLite</td></tr>`;
        }
    },

    // Controles táctiles en pantalla para móviles/tablets
    bindMobileTouchControls() {
        const bindTouch = (id, keyName) => {
            const el = document.getElementById(id);
            if (!el || !this.raceEngine) return;
            el.addEventListener("touchstart", (e) => {
                e.preventDefault();
                this.raceEngine.keys[keyName] = true;
            });
            el.addEventListener("touchend", (e) => {
                e.preventDefault();
                this.raceEngine.keys[keyName] = false;
            });
        };

        bindTouch("touch-left", "left");
        bindTouch("touch-right", "right");
        bindTouch("touch-gas", "up");
        bindTouch("touch-brake", "down");
        bindTouch("touch-nitro", "nitro");
    }
};

window.addEventListener("DOMContentLoaded", () => {
    GameApp.init();
});
