// Sistema de Autenticación y Conexión ECU - NEON VELOCITY
// CERO MOCKS: Conectado a FastAPI + SQLite mediante JWT

class SoundManager {
    constructor() {
        this.ctx = null;
        this.enabled = true;
    }

    init() {
        if (!this.ctx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                this.ctx = new AudioContext();
            }
        }
    }

    playClick() {
        if (!this.enabled) return;
        this.init();
        if (!this.ctx) return;
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(600, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.05);
            gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.05);
        } catch (e) {
            // Audio context policy
        }
    }

    playIgnition() {
        if (!this.enabled) return;
        this.init();
        if (!this.ctx) return;
        try {
            // Sonido de arranque de motor y nitro
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(80, now);
            osc.frequency.exponentialRampToValueAtTime(280, now + 0.4);
            osc.frequency.exponentialRampToValueAtTime(140, now + 0.8);

            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.8);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.8);
        } catch (e) {}
    }
}

const sfx = new SoundManager();

// Estado en memoria y token de sesión
const AuthState = {
    token: sessionStorage.getItem("neon_jwt_token") || null,
    user: null,

    setToken(token) {
        this.token = token;
        if (token) {
            sessionStorage.setItem("neon_jwt_token", token);
        } else {
            sessionStorage.removeItem("neon_jwt_token");
        }
    },

    clear() {
        this.token = null;
        this.user = null;
        sessionStorage.removeItem("neon_jwt_token");
    }
};

// UI Elements
const elements = {
    tabLogin: document.getElementById("tab-login"),
    tabRegister: document.getElementById("tab-register"),
    formLogin: document.getElementById("form-login"),
    formRegister: document.getElementById("form-register"),
    authContainer: document.getElementById("auth-container"),
    pilotDashboard: document.getElementById("pilot-dashboard"),
    
    // Login inputs
    loginUser: document.getElementById("login-username"),
    loginPass: document.getElementById("login-password"),
    
    // Register inputs
    regUser: document.getElementById("reg-username"),
    regAlias: document.getElementById("reg-alias"),
    regEmail: document.getElementById("reg-email"),
    regPass: document.getElementById("reg-password"),

    // Dashboard labels
    dashAlias: document.getElementById("dash-alias"),
    dashUsername: document.getElementById("dash-username"),
    dashEmail: document.getElementById("dash-email"),
    dashCash: document.getElementById("dash-cash"),
    dashRep: document.getElementById("dash-rep"),
    dashRacesWon: document.getElementById("dash-races-won"),
    dashRacesLost: document.getElementById("dash-races-lost"),
    dashDbStatus: document.getElementById("dash-db-status"),
    
    // Alerts
    authAlert: document.getElementById("auth-alert"),
    alertText: document.getElementById("alert-text"),
    
    // Diagnostics
    btnLogout: document.getElementById("btn-logout"),
    btnTestJwt: document.getElementById("btn-test-jwt"),
    diagConsole: document.getElementById("diag-console"),
    diagOutput: document.getElementById("diag-output")
};

// Utilidad para mostrar alertas
function showAlert(message, isError = true) {
    if (!elements.authAlert) return;
    elements.authAlert.classList.remove("hidden", "border-red-500", "text-red-400", "border-emerald-500", "text-emerald-400", "bg-red-950/60", "bg-emerald-950/60");
    if (isError) {
        elements.authAlert.classList.add("border-red-500", "text-red-400", "bg-red-950/60");
    } else {
        elements.authAlert.classList.add("border-emerald-500", "text-emerald-400", "bg-emerald-950/60");
    }
    elements.alertText.textContent = message;
}

function hideAlert() {
    if (elements.authAlert) {
        elements.authAlert.classList.add("hidden");
    }
}

// Registro en consola de diagnósticos
function logTerminal(title, data) {
    if (!elements.diagOutput) return;
    elements.diagConsole.classList.remove("hidden");
    const timestamp = new Date().toLocaleTimeString();
    const entry = `[${timestamp}] ${title}\n` + (typeof data === "object" ? JSON.stringify(data, null, 2) : data) + "\n\n";
    elements.diagOutput.textContent = entry + elements.diagOutput.textContent;
}

// Cambio de pestañas
elements.tabLogin.addEventListener("click", () => {
    sfx.playClick();
    elements.tabLogin.classList.add("racing-tab-active");
    elements.tabRegister.classList.remove("racing-tab-active");
    elements.tabRegister.classList.add("text-slate-400");
    elements.formLogin.classList.remove("hidden");
    elements.formRegister.classList.add("hidden");
    hideAlert();
});

elements.tabRegister.addEventListener("click", () => {
    sfx.playClick();
    elements.tabRegister.classList.add("racing-tab-active");
    elements.tabLogin.classList.remove("racing-tab-active");
    elements.tabLogin.classList.add("text-slate-400");
    elements.formRegister.classList.remove("hidden");
    elements.formLogin.classList.add("hidden");
    hideAlert();
});

// Manejo del formulario de Login
elements.formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    sfx.playClick();
    hideAlert();

    const username = elements.loginUser.value.trim();
    const password = elements.loginPass.value;

    if (!username || !password) {
        showAlert("Por favor ingrese usuario y contraseña");
        return;
    }

    const submitBtn = elements.formLogin.querySelector("button[type='submit']");
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="animate-pulse">SINCRONIZANDO ECU...</span>`;

    try {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail?.error || data.error || "Fallo en la autenticación");
        }

        sfx.playIgnition();
        AuthState.setToken(data.access_token);
        AuthState.user = data.user;
        logTerminal("LOGIN EXITOSO (HTTP 200) - JWT RECIBIDO", {
            token_type: data.token_type,
            user_id: data.user.id,
            username: data.user.username,
            cash: data.user.profile?.cash,
            rep: data.user.profile?.rep
        });

        renderDashboard(data.user);
    } catch (err) {
        showAlert(err.message, true);
        logTerminal("ERROR EN LOGIN (HTTP 401/400)", { error: err.message });
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
});

// Manejo del formulario de Registro
elements.formRegister.addEventListener("submit", async (e) => {
    e.preventDefault();
    sfx.playClick();
    hideAlert();

    const username = elements.regUser.value.trim();
    const driver_name = elements.regAlias.value.trim() || username;
    const email = elements.regEmail.value.trim();
    const password = elements.regPass.value;

    if (password.length < 6) {
        showAlert("La contraseña debe contener al menos 6 caracteres");
        return;
    }

    const submitBtn = elements.formRegister.querySelector("button[type='submit']");
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="animate-pulse">FIRMANDO CONTRATO CON EL SINDICATO...</span>`;

    try {
        const response = await fetch("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, driver_name, email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail?.error || data.error || "Error al registrar el piloto");
        }

        sfx.playIgnition();
        AuthState.setToken(data.access_token);
        AuthState.user = data.user;
        logTerminal("REGISTRO EXITOSO (HTTP 201) - PERFIL CREADO EN SQLITE", {
            user_id: data.user.id,
            driver_name: data.user.profile?.driver_name,
            initial_cash: `$${data.user.profile?.cash}`,
            rep: data.user.profile?.rep
        });

        renderDashboard(data.user);
    } catch (err) {
        showAlert(err.message, true);
        logTerminal("ERROR EN REGISTRO", { error: err.message });
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
});

// Renderizar Dashboard del Piloto
function renderDashboard(user) {
    elements.authContainer.classList.add("hidden");
    
    // Revelar barra de navegación del juego
    const mainNav = document.getElementById("main-nav");
    const quickRaceTop = document.getElementById("btn-quick-race-top");
    if (mainNav) mainNav.classList.remove("hidden");
    if (quickRaceTop) quickRaceTop.classList.remove("hidden");

    // Mostrar vista de dashboard
    if (typeof GameApp !== "undefined") {
        GameApp.switchView("view-dashboard");
    } else {
        elements.pilotDashboard.classList.remove("hidden");
    }

    elements.dashAlias.textContent = user.profile?.driver_name || user.username;
    elements.dashUsername.textContent = `@${user.username}`;
    elements.dashEmail.textContent = user.email;
    elements.dashCash.textContent = `$${(user.profile?.cash || 0).toLocaleString()}`;
    elements.dashRep.textContent = `${user.profile?.rep || 0} REP`;
    elements.dashRacesWon.textContent = user.profile?.races_won || 0;
    elements.dashRacesLost.textContent = user.profile?.races_lost || 0;

    // Cargar datos del garage en segundo plano
    if (typeof GameApp !== "undefined") {
        GameApp.loadGarage();
    }
}

// Botón de Cerrar Sesión
elements.btnLogout.addEventListener("click", () => {
    sfx.playClick();
    AuthState.clear();
    const mainNav = document.getElementById("main-nav");
    const quickRaceTop = document.getElementById("btn-quick-race-top");
    if (mainNav) mainNav.classList.add("hidden");
    if (quickRaceTop) quickRaceTop.classList.add("hidden");

    if (typeof GameApp !== "undefined") {
        document.querySelectorAll("[id^='view-']").forEach(v => v.classList.add("hidden"));
    }
    elements.authContainer.classList.remove("hidden");
    elements.loginPass.value = "";
    logTerminal("SESIÓN CERRADA", "Token purgado de la memoria de sesión.");
});

// Botón de Diagnóstico JWT contra /api/auth/me
elements.btnTestJwt.addEventListener("click", async () => {
    sfx.playClick();
    if (!AuthState.token) {
        logTerminal("ERROR", "No hay token JWT en sesión");
        return;
    }

    try {
        const response = await fetch("/api/auth/me", {
            headers: {
                "Authorization": `Bearer ${AuthState.token}`
            }
        });
        const data = await response.json();
        logTerminal("VERIFICACIÓN JWT (/api/auth/me) - STATUS " + response.status, data);
    } catch (err) {
        logTerminal("ERROR AL CONSULTAR /api/auth/me", { error: err.message });
    }
});

// Verificación inicial de sesión al cargar la página
window.addEventListener("DOMContentLoaded", async () => {
    if (AuthState.token) {
        try {
            const response = await fetch("/api/auth/me", {
                headers: { "Authorization": `Bearer ${AuthState.token}` }
            });
            if (response.ok) {
                const user = await response.json();
                AuthState.user = user;
                renderDashboard(user);
                logTerminal("SESIÓN RESTAURADA MEDIANTE TOKEN JWT REAL", {
                    driver: user.profile?.driver_name,
                    id: user.id
                });
            } else {
                AuthState.clear();
            }
        } catch (e) {
            AuthState.clear();
        }
    }
});
