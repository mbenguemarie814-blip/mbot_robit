// ─── RobotConnection : point d'entrée unique de l'app ──────────────────────
//   liaison (USB / WiFi / Bluetooth)  →  détection  →  pilote du robot
// Les pages et widgets n'utilisent que send({cmd…}) : ils ne savent pas
// quel robot est au bout.

import { BleTransport, SerialTransport, WebSocketTransport, type Transport } from "./robot/transports";
import { detectRobot } from "./robot/detect";
import { getRobotName, robotKey, setRobotName } from "./robot/names";
import { Autopilot, DEFAULT_AUTO, type AutoDriver, type AutoMode, type AutoOptions, type AutoState } from "./robot/autopilot";
import { LineFollower } from "./robot/linefollow";
import { wheelsToJoy, type RobotCommand, type RobotDriver, type RobotInfo, type Telemetry } from "./robot/types";

export type { RobotCommand, RobotInfo, Telemetry, AutoMode, AutoOptions, AutoState };
export { serializeCommand } from "./robot/drivers/jeunesse";

export type ConnectionMode = "webserial" | "websocket" | "wifi" | "bluetooth";
export type ConnectionStatus = "idle" | "connecting" | "connected" | "error";

export type ConnectionEvent =
    | { type: "status"; status: ConnectionStatus; error?: string; step?: string }
    | { type: "robot"; robot: RobotInfo | null }
    | { type: "telemetry"; telemetry: Telemetry }
    | { type: "data"; raw: string }
    /** Message à montrer à l'élève (arrêt de sécurité, reconnexion…). null = effacer. */
    | { type: "notice"; notice: Notice | null }
    /** Conduite automatique : état courant, null = arrêtée. */
    | { type: "auto"; auto: AutoState | null };

export type Notice = { level: "info" | "warn"; message: string };

/** Commandes qui font bouger le robot : elles reprennent la main sur la conduite auto. */
const MOTION: RobotCommand["cmd"][] = ["JOY", "DIR", "STOP", "DANCE"];

type Listener = (event: ConnectionEvent) => void;

export class RobotConnection {
    private transport: Transport | null = null;
    private driver: RobotDriver | null = null;
    private sink: (d: Uint8Array) => void = () => {};
    private listeners = new Set<Listener>();
    private _status: ConnectionStatus = "idle";
    private _robot: RobotInfo | null = null;
    private _telemetry: Telemetry = {};
    private _notice: Notice | null = null;
    private autopilot: AutoDriver | null = null;
    private autoOptions: AutoOptions = { ...DEFAULT_AUTO };

    wsUrl = "ws://192.168.4.1:81";
    baud = 115200;

    constructor() {
        if (typeof window === "undefined") return;
        // ─── Arrêts de sécurité ──────────────────────────────────────────────
        // Le firmware d'usine du mBot garde la dernière consigne moteurs :
        // l'app doit donc dire STOP elle-même dès qu'elle risque de ne plus
        // pouvoir le faire.
        document.addEventListener("visibilitychange", () => {
            // Onglet caché : le navigateur ralentit les timers (conduite auto
            // aveugle) et on ne voit plus le robot → tout s'arrête.
            if (document.visibilityState === "hidden") this.safetyStop("Onglet caché : robot arrêté par sécurité.", true);
        });
        window.addEventListener("pagehide", () => this.safetyStop("Page fermée.", true));
        // Fenêtre qui perd le focus pendant un pilotage manuel : le
        // « doigt levé » (pointerup) risque de ne jamais arriver → stop.
        // La conduite auto, elle, continue (la page reste visible).
        window.addEventListener("blur", () => {
            if (!this.autopilot?.running) this.safetyStop(null, false);
        });
    }

    private safetyStop(message: string | null, stopAuto: boolean) {
        if (!this.driver || this._status !== "connected") return;
        const wasAuto = !!this.autopilot?.running;
        if (stopAuto) this.stopAutoLoop();
        void this.driver.handle({ cmd: "STOP" }).catch(() => {});
        if (message && (wasAuto || stopAuto)) this.setNotice({ level: "warn", message });
    }

    private setNotice(n: Notice | null) {
        this._notice = n;
        this.emit({ type: "notice", notice: n });
    }

    subscribe(cb: Listener): () => void {
        this.listeners.add(cb);
        return () => { this.listeners.delete(cb); };
    }

    private emit(e: ConnectionEvent) { this.listeners.forEach((cb) => cb(e)); }

    private setStatus(status: ConnectionStatus, error?: string, step?: string) {
        this._status = status;
        this.emit({ type: "status", status, error, step });
    }

    get status() { return this._status; }
    get robot() { return this._robot; }
    get telemetry() { return this._telemetry; }
    get isConnected() { return this._status === "connected"; }
    get notice() { return this._notice; }
    get auto(): AutoState | null { return this.autopilot?.running ? this.autopilot.state : null; }

    /** Connecte, détecte le robot. Retourne ses infos (lève une erreur si échec). */
    async connect(mode: ConnectionMode): Promise<RobotInfo> {
        if (this.transport) await this.disconnect();
        this.setStatus("connecting", undefined, "Ouverture de la liaison…");

        const transport: Transport =
            mode === "webserial" ? new SerialTransport(this.baud)
            : mode === "bluetooth" ? new BleTransport()
            : new WebSocketTransport(this.wsUrl);

        // Les octets reçus avant la détection (bannière de démarrage) sont gardés
        const early: Uint8Array[] = [];
        this.sink = (d) => early.push(d);
        transport.onBytes((d) => this.sink(d));
        transport.onLost((reason) => void this.lost(reason));
        transport.onReconnect?.((phase) => {
            if (phase === "trying") {
                this.stopAutoLoop();
                this.setNotice({ level: "warn", message: "Bluetooth perdu… reconnexion en cours (le robot peut encore rouler !)" });
            } else {
                // Liaison revenue : premier ordre = STOP
                void this.driver?.handle({ cmd: "STOP" }).catch(() => {});
                this.setNotice({ level: "info", message: "Bluetooth reconnecté — robot arrêté par sécurité." });
            }
        });

        try {
            this.transport = transport;
            await transport.open();
            this.setStatus("connecting", undefined, "Recherche du robot…");
            const driver = await detectRobot(transport, early, (s) => { this.sink = s; });

            this.driver = driver;
            this.sink = (d) => driver.feed(d);
            const key = robotKey(driver.info.driver, transport.hint);
            this._robot = {
                ...driver.info,
                key,
                nickname: getRobotName(key, driver.info.driver),
                via: mode === "webserial" ? "USB"
                    : mode === "bluetooth" ? `Bluetooth ${transport.hint.bleName ?? ""}`.trim()
                    : `WiFi ${this.wsUrl}`,
            };
            this._telemetry = {};
            this.setNotice(null);
            driver.start(
                (t) => {
                    const now = Date.now();
                    this._telemetry = {
                        ...this._telemetry, ...t,
                        ...(t.distance !== undefined ? { distanceAt: now } : {}),
                        ...(t.line !== undefined ? { lineAt: now } : {}),
                    };
                    this.emit({ type: "telemetry", telemetry: this._telemetry });
                },
                (line) => this.emit({ type: "data", raw: line }),
            );
            this.emit({ type: "robot", robot: this._robot });
            this.setStatus("connected");
            return this._robot;
        } catch (err) {
            await transport.close().catch(() => {});
            this.transport = null;
            this.driver = null;
            const msg = err instanceof Error ? err.message : "Erreur inconnue";
            // L'utilisateur a fermé la fenêtre de choix du port / de l'appareil
            const cancelled = err instanceof DOMException && err.name === "NotFoundError";
            this.setStatus(cancelled ? "idle" : "error", cancelled ? undefined : msg);
            throw err;
        }
    }

    private async lost(reason: string) {
        if (!this.transport) return;
        this.stopAutoLoop();
        await this.driver?.dispose().catch(() => {});
        await this.transport.close().catch(() => {});
        this.transport = null;
        this.driver = null;
        this._robot = null;
        this.emit({ type: "robot", robot: null });
        this.setStatus("error", reason);
    }

    async disconnect() {
        this.stopAutoLoop();
        const transport = this.transport;
        this.transport = null;
        try {
            await this.driver?.dispose();
            await transport?.close();
        } finally {
            this.driver = null;
            this._robot = null;
            this.emit({ type: "robot", robot: null });
            this.setStatus("idle");
        }
    }

    /** Renomme le robot connecté (mémorisé dans le navigateur). */
    rename(name: string) {
        const n = name.trim();
        if (!this._robot?.key || !n) return;
        setRobotName(this._robot.key, n);
        this._robot = { ...this._robot, nickname: n };
        this.emit({ type: "robot", robot: this._robot });
    }

    async send(command: RobotCommand) {
        if (!this.driver || this._status !== "connected") return;
        // Un geste manuel (joystick, flèches, STOP, danse) reprend la main
        if (this.autopilot?.running && MOTION.includes(command.cmd)) this.stopAutoLoop();
        if (MOTION.includes(command.cmd) && this._notice) this.setNotice(null);
        await this.driver.handle(command);
    }

    // ─── Conduite automatique ────────────────────────────────────────────────

    /** Le robot connecté peut-il contourner les obstacles ? (roues + capteur de distance) */
    get canAuto() { return this.canMode("obstacle"); }

    /** Le robot connecté peut-il suivre une ligne ? (roues + suiveur de ligne) */
    get canLine() { return this.canMode("line"); }

    private canMode(mode: AutoMode) {
        const caps = this._robot?.caps ?? [];
        return caps.includes("drive") && caps.includes(mode === "line" ? "line" : "distance");
    }

    /** Lance un mode automatique (en arrête un autre s'il tourne). */
    startAuto(options?: Partial<AutoOptions>, mode: AutoMode = "obstacle") {
        const driver = this.driver;
        if (!driver || this._status !== "connected" || !this.canMode(mode)) return;
        if (options) this.autoOptions = { ...this.autoOptions, ...options };
        if (this.autopilot?.running) {
            if (this.autopilot.state.mode === mode) { this.autopilot.setOptions(this.autoOptions); return; }
            this.stopAutoLoop();
        }
        this.setNotice(null);
        const drive = (l: number, r: number) => { const j = wheelsToJoy(l, r); return driver.handle({ cmd: "JOY", x: j.x, y: j.y }); };
        const telemetry = () => this._telemetry;
        const onState = (state: AutoState) => this.emit({ type: "auto", auto: state });
        this.autopilot = mode === "line"
            ? new LineFollower(drive, telemetry, onState, this.autoOptions)
            : new Autopilot(drive, telemetry, onState, this.autoOptions);
        driver.setPollFocus?.(mode === "line" ? "line" : "distance");
        this.autopilot.start();
        this.emit({ type: "auto", auto: this.autopilot.state });
    }

    setAutoOptions(options: Partial<AutoOptions>) {
        this.autoOptions = { ...this.autoOptions, ...options };
        this.autopilot?.setOptions(this.autoOptions);
    }

    /** Arrête la conduite auto ET le robot. */
    stopAuto() {
        if (!this.autopilot?.running) return;
        this.stopAutoLoop();
        void this.driver?.handle({ cmd: "STOP" }).catch(() => {});
    }

    /** Arrête seulement la boucle (l'appelant envoie sa propre consigne). */
    private stopAutoLoop() {
        if (!this.autopilot?.running) return;
        this.autopilot.stop();
        this.autopilot = null;
        this.driver?.setPollFocus?.("all");
        this.emit({ type: "auto", auto: null });
    }

    /** Envoi brut (debug) : texte tel quel. */
    async sendRaw(raw: string) {
        if (!this.transport || this._status !== "connected") return;
        await this.transport.write(new TextEncoder().encode(raw.endsWith("\n") ? raw : raw + "\n"));
    }
}

export const robotConnection = new RobotConnection();
