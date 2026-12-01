// ─── RobotConnection : point d'entrée unique de l'app ──────────────────────
//   liaison (USB / WiFi / Bluetooth)  →  détection  →  pilote du robot
// Les pages et widgets n'utilisent que send({cmd…}) : ils ne savent pas
// quel robot est au bout.

import { BleTransport, SerialTransport, WebSocketTransport, type Transport } from "./robot/transports";
import { detectRobot } from "./robot/detect";
import { getRobotName, robotKey, setRobotName } from "./robot/names";
import type { RobotCommand, RobotDriver, RobotInfo, Telemetry } from "./robot/types";

export type { RobotCommand, RobotInfo, Telemetry };
export { serializeCommand } from "./robot/drivers/jeunesse";

export type ConnectionMode = "webserial" | "websocket" | "wifi" | "bluetooth";
export type ConnectionStatus = "idle" | "connecting" | "connected" | "error";

export type ConnectionEvent =
    | { type: "status"; status: ConnectionStatus; error?: string; step?: string }
    | { type: "robot"; robot: RobotInfo | null }
    | { type: "telemetry"; telemetry: Telemetry }
    | { type: "data"; raw: string };

type Listener = (event: ConnectionEvent) => void;

export class RobotConnection {
    private transport: Transport | null = null;
    private driver: RobotDriver | null = null;
    private sink: (d: Uint8Array) => void = () => {};
    private listeners = new Set<Listener>();
    private _status: ConnectionStatus = "idle";
    private _robot: RobotInfo | null = null;
    private _telemetry: Telemetry = {};

    wsUrl = "ws://192.168.4.1:81";
    baud = 115200;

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
            driver.start(
                (t) => { this._telemetry = { ...this._telemetry, ...t }; this.emit({ type: "telemetry", telemetry: this._telemetry }); },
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
        await this.driver?.dispose().catch(() => {});
        await this.transport.close().catch(() => {});
        this.transport = null;
        this.driver = null;
        this._robot = null;
        this.emit({ type: "robot", robot: null });
        this.setStatus("error", reason);
    }

    async disconnect() {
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
        await this.driver.handle(command);
    }

    /** Envoi brut (debug) : texte tel quel. */
    async sendRaw(raw: string) {
        if (!this.transport || this._status !== "connected") return;
        await this.transport.write(new TextEncoder().encode(raw.endsWith("\n") ? raw : raw + "\n"));
    }
}

export const robotConnection = new RobotConnection();
