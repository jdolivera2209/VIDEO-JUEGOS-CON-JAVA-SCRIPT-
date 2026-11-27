// Motor de Carreras Arcade Pseudo-3D - NEON VELOCITY
// Renderizado de carretera poligonal continua (CERO HUECOS), físicas, nitro, tráfico e IA de jefes

class RaceEngine {
    constructor(canvas, onFinishCallback) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");
        this.onFinish = onFinishCallback;

        // Dimensiones virtuales fijas
        this.width = canvas.width = 1024;
        this.height = canvas.height = 640;

        // Configuración de la pista
        this.roadWidth = 1800;
        this.segmentLength = 200;
        this.rumbleLength = 3;
        this.drawDistance = 160;
        this.totalSegments = 350;
        this.trackLength = this.totalSegments * this.segmentLength;
        this.segments = [];

        // Cámara
        this.cameraHeight = 850;
        this.cameraDepth = 0.84;

        // Estado del jugador
        this.playerX = 0; // -1 (izq) a +1 (der)
        this.position = 0;
        this.speed = 0;
        this.maxSpeed = 240; // km/h
        this.accel = 70;
        this.breaking = -140;
        this.decel = -30;
        this.nitro = 100;
        this.nitroActive = false;
        this.nitroBoost = 1.35;
        this.gear = 1;
        this.rpm = 0.2;
        this.carColor = "#00f0ff";
        this.underglowColor = "#00f0ff";

        // Parámetros del Jefe
        this.boss = null;
        this.bossPosition = 2500;
        this.bossX = 0.2;
        this.bossSpeed = 200;
        this.bossPerkTimer = 0;
        this.empActive = false;
        this.empTimer = 0;
        this.oilPuddles = [];

        // Tráfico civil
        this.traffic = [];

        // Estado del bucle
        this.running = false;
        this.animFrame = null;
        this.lastTime = 0;
        this.raceTime = 0;
        this.maxSpeedAchieved = 0;

        // Teclado
        this.keys = { left: false, right: false, up: false, down: false, nitro: false };
        this.bindEvents();
    }

    bindEvents() {
        window.addEventListener("keydown", (e) => {
            if (!this.running) return;
            if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") this.keys.left = true;
            if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") this.keys.right = true;
            if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") this.keys.up = true;
            if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") this.keys.down = true;
            if (e.code === "Space") {
                this.keys.nitro = true;
                e.preventDefault();
            }
        });

        window.addEventListener("keyup", (e) => {
            if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") this.keys.left = false;
            if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") this.keys.right = false;
            if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
                this.keys.up = false;
                if (typeof gameAudio !== "undefined") gameAudio.playTurboBlowOff();
            }
            if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") this.keys.down = false;
            if (e.code === "Space") this.keys.nitro = false;
        });
    }

    buildTrack() {
        this.segments = [];
        for (let i = 0; i < this.totalSegments; i++) {
            // Curvas dinámicas
            const curve = (i > 30 && i < 90) ? 2.8 : (i > 120 && i < 180) ? -3.2 : (i > 210 && i < 270) ? 3.6 : 0;
            // Elevaciones y colinas suaves
            const hill = (i > 50 && i < 110) ? Math.sin((i - 50) / 10) * 800 : (i > 160 && i < 220) ? Math.sin((i - 160) / 10) * 1100 : 0;

            // Paleta de colores de alto contraste estilo Need for Speed
            const isAlt = Math.floor(i / this.rumbleLength) % 2 === 0;
            this.segments.push({
                index: i,
                p1: { world: { z: i * this.segmentLength, y: hill }, camera: {}, screen: {} },
                p2: { world: { z: (i + 1) * this.segmentLength, y: hill }, camera: {}, screen: {} },
                curve: curve,
                color: isAlt ? {
                    road: "#22273d",       // Asfalto azul noche iluminado
                    grass: "#0a0c16",      // Terreno exterior oscuro
                    rumble: "#00f0ff",     // Neón cian reflectivo
                    lane: "#ffffff"        // Línea central reflectiva
                } : {
                    road: "#1b1f33",       // Asfalto alternante
                    grass: "#07080f",      // Terreno exterior
                    rumble: "#ff007f",     // Neón rosa eléctrico
                    lane: "transparent"    // Línea discontinua
                }
            });
        }
        this.trackLength = this.totalSegments * this.segmentLength;

        // Tráfico civil
        this.traffic = [];
        for (let i = 0; i < 20; i++) {
            this.traffic.push({
                position: (i + 1) * 3200 + Math.random() * 600,
                x: (Math.random() * 1.3) - 0.65,
                speed: 120 + Math.random() * 45,
                color: ["#ffaa00", "#00ff88", "#ff3366", "#ffffff"][i % 4]
            });
        }

        this.oilPuddles = [];
    }

    start(carConfig, bossConfig = null) {
        this.buildTrack();
        this.boss = bossConfig;

        // Cargar estadísticas del auto
        this.maxSpeed = carConfig.calc_speed || 240;
        this.accel = 75 + (carConfig.calc_accel ? (6.0 - carConfig.calc_accel) * 22 : 0);
        this.carColor = carConfig.color || "#00f0ff";
        this.underglowColor = carConfig.underglow || "#00f0ff";
        this.nitroBoost = carConfig.calc_nitro || 1.35;

        // Reset de carrera
        this.position = 0;
        this.playerX = 0;
        this.speed = 0;
        this.nitro = 100;
        this.raceTime = 0;
        this.maxSpeedAchieved = 0;
        this.empActive = false;
        this.empTimer = 0;

        // Posición del jefe
        if (this.boss) {
            this.bossPosition = 2200;
            this.bossX = 0.25;
            this.bossSpeed = this.maxSpeed * (0.86 + (this.boss.difficulty * 0.09));
            this.triggerRadioMessage(this.boss.name, this.boss.quote);
        }

        this.running = true;
        this.lastTime = performance.now();
        if (typeof gameAudio !== "undefined") {
            gameAudio.startEngine();
            gameAudio.startSynthwaveMusic();
        }

        this.loop(this.lastTime);
    }

    triggerRadioMessage(sender, text) {
        const box = document.getElementById("radio-box");
        const senderLabel = document.getElementById("radio-sender");
        const textLabel = document.getElementById("radio-text");
        if (box && senderLabel && textLabel) {
            senderLabel.textContent = `📻 [CANAL RIVAL] ${sender.toUpperCase()}:`;
            textLabel.textContent = `"${text}"`;
            box.classList.remove("hidden");
            clearTimeout(this.radioTimeout);
            this.radioTimeout = setTimeout(() => {
                box.classList.add("hidden");
            }, 5500);
        }
    }

    stop() {
        this.running = false;
        if (this.animFrame) cancelAnimationFrame(this.animFrame);
        if (typeof gameAudio !== "undefined") {
            gameAudio.stopEngine();
            gameAudio.stopSynthwaveMusic();
        }
    }

    loop(now) {
        if (!this.running) return;
        const dt = Math.min((now - this.lastTime) / 1000, 0.1);
        this.lastTime = now;

        this.update(dt);
        this.render();

        this.animFrame = requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
        this.raceTime += dt;

        // 1. Aceleración, Freno y Nitro
        let currentMaxSpeed = this.maxSpeed;
        this.nitroActive = false;

        if (this.keys.nitro && this.nitro > 0 && !this.empActive) {
            this.nitroActive = true;
            this.nitro = Math.max(0, this.nitro - dt * 28);
            currentMaxSpeed *= this.nitroBoost;
            if (typeof gameAudio !== "undefined" && Math.random() < 0.1) gameAudio.playNitro();
        } else if (!this.keys.nitro && this.nitro < 100) {
            if (this.speed > 130) this.nitro = Math.min(100, this.nitro + dt * 5);
        }

        if (this.keys.up) {
            this.speed = Math.min(currentMaxSpeed, this.speed + this.accel * dt * (this.nitroActive ? 1.7 : 1.0));
        } else if (this.keys.down) {
            this.speed = Math.max(0, this.speed + this.breaking * dt);
        } else {
            this.speed = Math.max(0, this.speed + this.decel * dt);
        }

        if (this.speed > this.maxSpeedAchieved) {
            this.maxSpeedAchieved = Math.round(this.speed);
        }

        // 2. Curvas centrífugas y volante
        const playerSegment = this.getSegment(this.position);
        const curveForce = playerSegment.curve * (this.speed / this.maxSpeed);
        this.playerX -= curveForce * dt * 0.45;

        if (this.keys.left) {
            this.playerX -= dt * (1.1 + (this.speed / this.maxSpeed) * 0.5);
            if (Math.abs(curveForce) > 1.0 && typeof gameAudio !== "undefined" && Math.random() < 0.08) {
                gameAudio.playSkid();
            }
        }
        if (this.keys.right) {
            this.playerX += dt * (1.1 + (this.speed / this.maxSpeed) * 0.5);
            if (Math.abs(curveForce) > 1.0 && typeof gameAudio !== "undefined" && Math.random() < 0.08) {
                gameAudio.playSkid();
            }
        }

        // Fricción fuera del asfalto (pasto/guardrail)
        if (this.playerX < -1.05 || this.playerX > 1.05) {
            if (this.speed > 80) {
                this.speed = Math.max(80, this.speed - dt * 170);
                if (typeof gameAudio !== "undefined" && Math.random() < 0.1) gameAudio.playSkid();
            }
        }
        this.playerX = Math.max(-1.4, Math.min(1.4, this.playerX));

        // Avance en la carretera
        this.position += this.speed * 12 * dt;

        // 3. Audio de RPM del motor
        this.gear = Math.min(6, Math.max(1, Math.floor((this.speed / this.maxSpeed) * 6) + 1));
        const gearFraction = ((this.speed / (this.maxSpeed / 6)) % 1);
        this.rpm = 0.2 + gearFraction * 0.8;
        if (typeof gameAudio !== "undefined") {
            gameAudio.updateEngineRPM(this.rpm, this.speed);
        }

        // 4. Tráfico
        for (let car of this.traffic) {
            car.position += car.speed * 8 * dt;
            // Colisión con jugador
            if (Math.abs(car.position - this.position) < 180) {
                if (Math.abs(car.x - this.playerX) < 0.28) {
                    this.speed *= 0.48;
                    if (typeof gameAudio !== "undefined") gameAudio.playCrash();
                    car.position += 350;
                }
            }
        }

        // 5. Jefe de la Blacklist
        if (this.boss) {
            const targetBossSpeed = this.bossSpeed * (this.position > this.bossPosition ? 1.12 : 0.96);
            this.bossPosition += targetBossSpeed * 10 * dt;
            this.bossX += Math.sin(this.raceTime * 2.2) * 0.015;

            // Habilidades del jefe
            this.bossPerkTimer += dt;
            if (this.bossPerkTimer > 8.0) {
                this.bossPerkTimer = 0;
                this.triggerBossPerk();
            }

            // Embestida Jefe #3 (Grizzly)
            if (this.boss.rank === 3 && Math.abs(this.bossPosition - this.position) < 150) {
                if (Math.abs(this.bossX - this.playerX) < 0.35) {
                    this.playerX = this.playerX > this.bossX ? this.playerX + 0.38 : this.playerX - 0.38;
                    this.speed *= 0.65;
                    if (typeof gameAudio !== "undefined") gameAudio.playCrash();
                    this.triggerRadioMessage(this.boss.name, "¡Te dije que no te pusieras a mi lado, chatarra!");
                }
            }
        }

        // Temporizador EMP
        if (this.empActive) {
            this.empTimer -= dt;
            if (this.empTimer <= 0) this.empActive = false;
        }

        // Aceite en pista
        for (let i = this.oilPuddles.length - 1; i >= 0; i--) {
            const oil = this.oilPuddles[i];
            if (Math.abs(oil.position - this.position) < 120 && Math.abs(oil.x - this.playerX) < 0.3) {
                this.playerX += (Math.random() > 0.5 ? 0.35 : -0.35);
                this.speed *= 0.7;
                if (typeof gameAudio !== "undefined") gameAudio.playSkid();
                this.oilPuddles.splice(i, 1);
            }
        }

        // 6. Llegada a la meta
        if (this.position >= this.trackLength) {
            this.finishRace();
        }

        this.updateHUD();
    }

    triggerBossPerk() {
        if (!this.boss) return;
        switch (this.boss.boss_perk) {
            case "oil_spill":
                this.oilPuddles.push({ position: this.bossPosition - 100, x: this.bossX });
                this.triggerRadioMessage(this.boss.name, "¡A ver cómo derrapas sobre este aceite, novato!");
                break;
            case "emp_blast":
                if (Math.abs(this.bossPosition - this.position) < 3000) {
                    this.empActive = true;
                    this.empTimer = 4.0;
                    this.triggerRadioMessage(this.boss.name, "¡PULSO EMP DISPARADO! Tu telemetría y Nitro están fritos.");
                }
                break;
            case "draft_dash":
                this.bossPosition += 1200;
                this.triggerRadioMessage(this.boss.name, "¡Adiós, novato! ¡Cómeme el rebufo!");
                break;
            case "infinite_nitro":
                this.bossPosition += 1500;
                this.triggerRadioMessage(this.boss.name, "¡ESTE ES EL PODER DE MI PROTOTIPO V12!");
                break;
        }
    }

    finishRace() {
        this.running = false;
        if (typeof gameAudio !== "undefined") {
            gameAudio.stopEngine();
            gameAudio.stopSynthwaveMusic();
        }

        const won = this.boss ? (this.position >= this.bossPosition) : true;
        if (won && typeof gameAudio !== "undefined") gameAudio.playVictory();

        if (this.onFinish) {
            this.onFinish({
                won: won,
                time_seconds: Math.round(this.raceTime * 10) / 10,
                top_speed_kmh: this.maxSpeedAchieved,
                boss: this.boss
            });
        }
    }

    getSegment(z) {
        return this.segments[Math.floor(z / this.segmentLength) % this.totalSegments];
    }

    // DIBUJAR TRAPECIO SÓLIDO (CERO HUECOS)
    drawTrapezoid(ctx, x1, y1, w1, x2, y2, w2, color) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x1 - w1, y1);
        ctx.lineTo(x1 + w1, y1);
        ctx.lineTo(x2 + w2, y2);
        ctx.lineTo(x2 - w2, y2);
        ctx.closePath();
        ctx.fill();
    }

    // RENDERIZADO VISUAL
    render() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.width, this.height);

        // 1. Cielo y Skyline nocturno
        this.drawSkyline();

        const baseSegment = this.getSegment(this.position);
        const basePercent = (this.position % this.segmentLength) / this.segmentLength;
        const cameraX = this.playerX * this.roadWidth;
        const cameraY = this.cameraHeight + (baseSegment.p1.world.y || 0);

        // PASO 1: Proyectar coordenadas de pantalla de adelante hacia atrás
        let x = 0;
        let dx = -(baseSegment.curve * basePercent);

        for (let n = 0; n < this.drawDistance; n++) {
            const segment = this.segments[(baseSegment.index + n) % this.totalSegments];
            const looped = segment.index < baseSegment.index;
            const segmentZ = (looped ? this.trackLength : 0) + segment.p1.world.z - this.position;

            segment.p1.camera.z = segmentZ;
            segment.p2.camera.z = segmentZ + this.segmentLength;

            if (segment.p1.camera.z <= 0) continue;

            // Proyección p1
            segment.p1.camera.x = (x * this.roadWidth) - cameraX;
            segment.p1.camera.y = segment.p1.world.y - cameraY;
            segment.p1.screen.scale = this.cameraDepth / segment.p1.camera.z;
            segment.p1.screen.x = Math.round((this.width / 2) + (segment.p1.screen.scale * segment.p1.camera.x * this.width / 2));
            segment.p1.screen.y = Math.round((this.height / 2) - (segment.p1.screen.scale * segment.p1.camera.y * this.height / 2));
            segment.p1.screen.w = Math.round(segment.p1.screen.scale * this.roadWidth * this.width / 2);

            x += dx;
            dx += segment.curve;

            // Proyección p2
            segment.p2.camera.x = (x * this.roadWidth) - cameraX;
            segment.p2.camera.y = segment.p2.world.y - cameraY;
            segment.p2.screen.scale = this.cameraDepth / segment.p2.camera.z;
            segment.p2.screen.x = Math.round((this.width / 2) + (segment.p2.screen.scale * segment.p2.camera.x * this.width / 2));
            segment.p2.screen.y = Math.round((this.height / 2) - (segment.p2.screen.scale * segment.p2.camera.y * this.height / 2));
            segment.p2.screen.w = Math.round(segment.p2.screen.scale * this.roadWidth * this.width / 2);
        }

        // PASO 2: Dibujar segmentos continuos desde el horizonte hacia la cámara (Back to Front)
        const horizonY = this.height / 2;

        for (let n = this.drawDistance - 1; n >= 0; n--) {
            const segment = this.segments[(baseSegment.index + n) % this.totalSegments];
            const p1 = segment.p1;
            const p2 = segment.p2;

            if (p1.camera.z <= 0 || p2.screen.y >= p1.screen.y || p1.screen.y < horizonY) continue;

            // A. Terreno exterior (césped / asfalto lateral)
            ctx.fillStyle = segment.color.grass;
            ctx.fillRect(0, p2.screen.y, this.width, p1.screen.y - p2.screen.y + 1);

            // B. Cordón reflectivo neón (Rumble strip ancho)
            this.drawTrapezoid(
                ctx,
                p1.screen.x, p1.screen.y, p1.screen.w * 1.18,
                p2.screen.x, p2.screen.y, p2.screen.w * 1.18,
                segment.color.rumble
            );

            // C. Asfalto de la Carretera (Totalmente visible y contrastado)
            this.drawTrapezoid(
                ctx,
                p1.screen.x, p1.screen.y, p1.screen.w,
                p2.screen.x, p2.screen.y, p2.screen.w,
                segment.color.road
            );

            // D. Línea central discontinua reflectiva
            if (segment.color.lane !== "transparent") {
                const lw1 = Math.max(1, p1.screen.w * 0.028);
                const lw2 = Math.max(1, p2.screen.w * 0.028);
                this.drawTrapezoid(
                    ctx,
                    p1.screen.x, p1.screen.y, lw1,
                    p2.screen.x, p2.screen.y, lw2,
                    segment.color.lane
                );
            }

            // E. Cintas de luz Neón en los guardarraíles
            ctx.strokeStyle = segment.color.rumble;
            ctx.lineWidth = Math.max(1, Math.min(4, p1.screen.w * 0.015));
            ctx.beginPath();
            ctx.moveTo(p1.screen.x - p1.screen.w * 1.18, p1.screen.y);
            ctx.lineTo(p2.screen.x - p2.screen.w * 1.18, p2.screen.y);
            ctx.moveTo(p1.screen.x + p1.screen.w * 1.18, p1.screen.y);
            ctx.lineTo(p2.screen.x + p2.screen.w * 1.18, p2.screen.y);
            ctx.stroke();

            // F. Meta en el último segmento
            if (segment.index === this.totalSegments - 1) {
                this.drawFinishLine(p1, p2);
            }
        }

        // PASO 3: Dibujar manchas de aceite
        for (let oil of this.oilPuddles) {
            const relZ = oil.position - this.position;
            if (relZ > 0 && relZ < 7000) {
                const scale = this.cameraDepth / (relZ / 1000);
                const sy = (this.height / 2) + (this.cameraHeight * scale);
                const sx = (this.width / 2) + (oil.x * this.roadWidth * scale * 0.5) - (this.playerX * this.roadWidth * scale * 0.5);
                ctx.fillStyle = "rgba(10, 10, 15, 0.95)";
                ctx.beginPath();
                ctx.ellipse(sx, sy, 35 * scale, 14 * scale, 0, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // PASO 4: Dibujar Tráfico Civil
        for (let car of this.traffic) {
            const relZ = car.position - this.position;
            if (relZ > 50 && relZ < 8500) {
                this.drawRivalCar(car.x, relZ, car.color, "CIVIL");
            }
        }

        // PASO 5: Dibujar Jefe de la Blacklist
        if (this.boss) {
            const relZ = this.bossPosition - this.position;
            if (relZ > -250 && relZ < 9500) {
                this.drawRivalCar(this.bossX, relZ, this.boss.vehicle_color, `#${this.boss.rank} ${this.boss.name}`);
            }
        }

        // PASO 6: Dibujar Auto del Jugador (Primer plano)
        this.drawPlayerCar();

        // PASO 7: Efecto Glitch EMP
        if (this.empActive) {
            ctx.fillStyle = "rgba(0, 240, 255, 0.2)";
            for (let i = 0; i < 8; i++) {
                ctx.fillRect(0, Math.random() * this.height, this.width, 3);
            }
        }
    }

    drawFinishLine(p1, p2) {
        const ctx = this.ctx;
        const checks = 12;
        const w1 = p1.screen.w;
        const w2 = p2.screen.w;
        for (let c = 0; c < checks; c++) {
            const f1 = (c / checks) * 2 - 1;
            const f2 = ((c + 1) / checks) * 2 - 1;
            const col = (c % 2 === 0) ? "#ffffff" : "#000000";
            this.drawTrapezoid(
                ctx,
                p1.screen.x + (f1 + f2) / 2 * w1 / 2, p1.screen.y, (w1 / checks),
                p2.screen.x + (f1 + f2) / 2 * w2 / 2, p2.screen.y, (w2 / checks),
                col
            );
        }
    }

    drawSkyline() {
        const ctx = this.ctx;
        const grad = ctx.createLinearGradient(0, 0, 0, this.height / 2);
        grad.addColorStop(0, "#04050a");
        grad.addColorStop(0.7, "#0f1326");
        grad.addColorStop(1, "#1c0d33");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.width, this.height / 2);

        // Luna cibernética neón
        ctx.fillStyle = "#00f0ff";
        ctx.shadowColor = "#00f0ff";
        ctx.shadowBlur = 25;
        ctx.beginPath();
        ctx.arc(this.width * 0.8, 80, 35, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Siluetas de rascacielos con ventanas neón
        ctx.fillStyle = "#090b14";
        const buildings = [
            [40, 180, 70], [120, 220, 90], [220, 160, 60], [290, 260, 100],
            [410, 190, 80], [510, 240, 110], [640, 170, 75], [740, 270, 95], [860, 200, 85]
        ];
        buildings.forEach(([bx, bh, bw]) => {
            ctx.fillRect(bx, this.height / 2 - bh, bw, bh);
            ctx.fillStyle = "rgba(0, 240, 255, 0.45)";
            for (let wy = this.height / 2 - bh + 15; wy < this.height / 2 - 10; wy += 25) {
                for (let wx = bx + 10; wx < bx + bw - 10; wx += 18) {
                    if (Math.sin(wx * wy) > 0.2) ctx.fillRect(wx, wy, 4, 8);
                }
            }
            ctx.fillStyle = "#090b14";
        });
    }

    drawPlayerCar() {
        const ctx = this.ctx;
        const cx = this.width / 2;
        const cy = this.height - 75;

        // Resplandor Neón Underglow
        ctx.shadowColor = this.underglowColor;
        ctx.shadowBlur = 32;
        ctx.fillStyle = this.underglowColor;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 30, 90, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Llamas de Nitro
        if (this.nitroActive) {
            ctx.fillStyle = "#00f0ff";
            ctx.beginPath();
            ctx.moveTo(cx - 35, cy + 25);
            ctx.lineTo(cx - 30, cy + 55 + Math.random() * 20);
            ctx.lineTo(cx - 25, cy + 25);
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(cx + 25, cy + 25);
            ctx.lineTo(cx + 30, cy + 55 + Math.random() * 20);
            ctx.lineTo(cx + 35, cy + 25);
            ctx.fill();
        }

        // Chasis del auto
        ctx.fillStyle = "#0e111a";
        ctx.beginPath();
        ctx.roundRect(cx - 75, cy - 25, 150, 50, 10);
        ctx.fill();

        // Carrocería deportiva con color del jugador
        ctx.fillStyle = this.carColor;
        ctx.beginPath();
        ctx.moveTo(cx - 65, cy + 20);
        ctx.lineTo(cx - 70, cy - 5);
        ctx.lineTo(cx - 45, cy - 35);
        ctx.lineTo(cx + 45, cy - 35);
        ctx.lineTo(cx + 70, cy - 5);
        ctx.lineTo(cx + 65, cy + 20);
        ctx.closePath();
        ctx.fill();

        // Parabrisas polarizado
        ctx.fillStyle = "rgba(10, 20, 35, 0.95)";
        ctx.beginPath();
        ctx.moveTo(cx - 40, cy - 30);
        ctx.lineTo(cx + 40, cy - 30);
        ctx.lineTo(cx + 55, cy - 10);
        ctx.lineTo(cx - 55, cy - 10);
        ctx.closePath();
        ctx.fill();

        // Alerón trasero de carbono
        ctx.fillStyle = "#08090d";
        ctx.fillRect(cx - 75, cy - 42, 150, 7);
        ctx.fillRect(cx - 50, cy - 35, 8, 10);
        ctx.fillRect(cx + 42, cy - 35, 8, 10);

        // Luces traseras LED
        ctx.fillStyle = this.keys.down ? "#ff0033" : "#ff2244";
        ctx.shadowColor = "#ff0033";
        ctx.shadowBlur = this.keys.down ? 25 : 12;
        ctx.fillRect(cx - 65, cy - 2, 35, 7);
        ctx.fillRect(cx + 30, cy - 2, 35, 7);
        ctx.shadowBlur = 0;

        // Escapes
        ctx.fillStyle = "#222";
        ctx.fillRect(cx - 40, cy + 18, 15, 6);
        ctx.fillRect(cx + 25, cy + 18, 15, 6);
    }

    drawRivalCar(rx, relZ, color, label) {
        const ctx = this.ctx;
        const scale = this.cameraDepth / (relZ / 1000);
        const sy = (this.height / 2) + (this.cameraHeight * scale);
        const sx = (this.width / 2) + (rx * this.roadWidth * scale * 0.5) - (this.playerX * this.roadWidth * scale * 0.5);

        const carW = 140 * scale;
        const carH = 50 * scale;

        if (sy < this.height / 2 || sy > this.height) return;

        // Neón bajo el auto rival
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(sx, sy + 15 * scale, carW * 0.6, 10 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Carrocería rival
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(sx - carW / 2, sy - carH / 2, carW, carH, 6 * scale);
        ctx.fill();

        // Techo polarizado
        ctx.fillStyle = "#08090d";
        ctx.fillRect(sx - carW * 0.35, sy - carH * 0.8, carW * 0.7, carH * 0.5);

        // Luces rojas rival
        ctx.fillStyle = "#ff0033";
        ctx.fillRect(sx - carW * 0.45, sy - 2 * scale, carW * 0.25, 4 * scale);
        ctx.fillRect(sx + carW * 0.2, sy - 2 * scale, carW * 0.25, 4 * scale);

        // Etiqueta flotante con nombre
        ctx.fillStyle = "#ffffff";
        ctx.font = `bold ${Math.max(9, Math.floor(14 * scale))}px Orbitron, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(label, sx, sy - carH * 1.1);
    }

    updateHUD() {
        const kmhEl = document.getElementById("hud-speed");
        const gearEl = document.getElementById("hud-gear");
        const nitroBar = document.getElementById("hud-nitro-bar");
        const progressEl = document.getElementById("hud-progress");
        const bossDistanceEl = document.getElementById("hud-boss-distance");

        if (kmhEl) kmhEl.textContent = Math.round(this.speed);
        if (gearEl) gearEl.textContent = `G${this.gear}`;
        if (nitroBar) nitroBar.style.width = `${this.nitro}%`;

        // Barra de progreso
        const progressPct = Math.min(100, Math.round((this.position / this.trackLength) * 100));
        if (progressEl) progressEl.style.width = `${progressPct}%`;

        // Distancia al Jefe
        if (bossDistanceEl && this.boss) {
            const dist = Math.round((this.bossPosition - this.position) / 10);
            if (dist > 0) {
                bossDistanceEl.textContent = `JEFE: +${dist}m ADELANTE`;
                bossDistanceEl.className = "text-amber-400 font-mono text-xs";
            } else {
                bossDistanceEl.textContent = `¡LIDERANDO! ${Math.abs(dist)}m SOBRE EL JEFE`;
                bossDistanceEl.className = "text-emerald-400 font-mono text-xs";
            }
        }
    }
}
