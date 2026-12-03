// ─── Pilote Makeblock (mBot / mCore, firmware d'usine mBlock) ──────────────
// Protocole binaire « FF 55 », vérifié sur un mBot (firmware 06.01.107) :
//
//   Requête : FF 55 | len | index | action | device | port | données…
//             action 01 = lire, 02 = exécuter     (len = octets après len)
//   Réponse : FF 55 | index | type | valeur | 0D 0A
//             type 01 octet · 02 float · 03 short · 04 texte · 05 double · 06 long
//   Accusé  : FF 55 0D 0A   (après chaque commande « exécuter »)
//
// Câblage mBot : M1 = roue gauche, M2 = roue droite (montées face à face :
// avancer = M1 négatif, M2 positif). Ultrason port 3, suiveur de ligne port 2.

import {
    type PollFocus, type RobotCommand, type RobotDriver, type RobotInfo, type Telemetry,
    clamp, dirToWheels, hexToRgb, mixJoystick,
} from "../types";

export const DEV = {
    VERSION: 0x00, ULTRASONIC: 0x01, LIGHT: 0x03, DUAL_MOTOR: 0x05,
    RGBLED: 0x08, MOTOR: 0x0a, LINE: 0x11, TONE: 0x22, BUTTON_INNER: 0x23,
} as const;

export const PORT = { P1: 1, P2: 2, P3: 3, P4: 4, LIGHT_ONBOARD: 6, ONBOARD: 7, M1: 9, M2: 10 } as const;

type Value = number | string;
type Frame = { kind: "ack" } | { kind: "value"; index: number; value: Value };

/** Construit une trame FF 55. */
export function ff55(index: number, action: 1 | 2, device: number, payload: number[] = []): Uint8Array {
    const body = [index & 0xff, action, device, ...payload];
    return new Uint8Array([0xff, 0x55, body.length, ...body]);
}

const int16 = (v: number) => { const n = Math.round(v) & 0xffff; return [n & 0xff, n >> 8]; };

/** Découpe le flux d'octets en trames FF 55, et le reste en lignes de texte. */
export class Ff55Parser {
    private buf: number[] = [];
    private text = "";
    onFrame: (f: Frame) => void = () => {};
    onText: (line: string) => void = () => {};

    push(data: Uint8Array) {
        for (const b of data) this.buf.push(b);
        for (;;) {
            const start = this.findHeader();
            // Octets avant l'entête = texte (ex. « Version: 06.01.107 » au démarrage)
            // (sans entête, on garde seulement un 0xFF final : début possible d'une trame)
            const keep = start === -1 ? (this.buf[this.buf.length - 1] === 0xff ? 1 : 0) : 0;
            const head = this.buf.splice(0, start === -1 ? this.buf.length - keep : start);
            this.pushText(head);
            if (start === -1 || this.buf.length < 4) return;

            if (this.buf[2] === 0x0d && this.buf[3] === 0x0a) {
                this.buf.splice(0, 4);
                this.onFrame({ kind: "ack" });
                continue;
            }
            const type = this.buf[3];
            const size = ({ 1: 1, 2: 4, 3: 2, 5: 4, 6: 4 } as Record<number, number>)[type]
                ?? (type === 4 ? (this.buf.length > 4 ? 1 + this.buf[4] : -1) : -2);
            if (size === -2) { this.buf.splice(0, 2); continue; }           // type inconnu → resynchronise
            const total = 4 + size + 2;
            if (size === -1 || this.buf.length < total) return;              // trame incomplète
            if (this.buf[total - 2] !== 0x0d || this.buf[total - 1] !== 0x0a) { this.buf.splice(0, 2); continue; }

            const frame = this.buf.splice(0, total);
            const p = new Uint8Array(frame.slice(4, 4 + size));
            const dv = new DataView(p.buffer);
            let value: Value;
            switch (type) {
                case 1: value = p[0]; break;
                case 3: value = dv.getInt16(0, true); break;
                case 4: value = new TextDecoder().decode(p.slice(1)); break;
                case 6: value = dv.getInt32(0, true); break;
                default: value = dv.getFloat32(0, true);
            }
            this.onFrame({ kind: "value", index: frame[2], value });
        }
    }

    private findHeader(): number {
        for (let i = 0; i < this.buf.length - 1; i++) if (this.buf[i] === 0xff && this.buf[i + 1] === 0x55) return i;
        return -1;
    }

    private pushText(bytes: number[]) {
        for (const b of bytes) {
            if (b === 0x0a) { const l = this.text.trim(); if (l) this.onText(l); this.text = ""; }
            else if (b >= 0x20 && b < 0x7f) this.text += String.fromCharCode(b);
        }
    }
}

export class MakeblockDriver implements RobotDriver {
    readonly info: RobotInfo;
    private write: (d: Uint8Array) => Promise<void>;
    private parser = new Ff55Parser();
    private pending = new Map<number, (v: Value | null) => void>();
    private nextIndex = 1;
    private speed = 60;
    private lastDrive = "";
    private danceToken = 0;
    private polling = false;
    private focus: PollFocus = "all";
    private pollTimer: ReturnType<typeof setTimeout> | null = null;

    constructor(write: (d: Uint8Array) => Promise<void>, info: Partial<RobotInfo> = {}) {
        this.write = write;
        this.info = {
            driver: "makeblock",
            name: "Makeblock mBot (mCore)",
            board: "ATmega328P",
            caps: ["drive", "led", "led-color", "beep", "distance", "line", "light", "dance"],
            detectedBy: "",
            ...info,
        };
        this.parser.onFrame = (f) => {
            if (f.kind !== "value") return;
            const resolve = this.pending.get(f.index);
            if (resolve) { this.pending.delete(f.index); resolve(f.value); }
        };
    }

    feed(data: Uint8Array) { this.parser.push(data); }

    // ─── File d'envoi avec priorité ─────────────────────────────────────────
    // Une seule écriture à la fois (le Bluetooth est lent : ~30-50 ms par paquet).
    // La consigne moteurs a sa propre case « urgente » : elle passe AVANT les
    // lectures de capteurs / LED / sons en attente, et une nouvelle consigne
    // remplace l'ancienne pas encore partie (on ne rejoue pas tout le joystick).

    private urgent: Uint8Array | null = null;
    private urgentWaiters: (() => void)[] = [];
    private outbox: { data: Uint8Array; resolve: () => void; reject: (e: unknown) => void }[] = [];
    private sending = false;

    private send(data: Uint8Array): Promise<void> {
        return new Promise((resolve, reject) => {
            this.outbox.push({ data, resolve, reject });
            void this.pump();
        });
    }

    private async pump() {
        if (this.sending) return;
        this.sending = true;
        try {
            for (;;) {
                if (this.urgent) {
                    const frame = this.urgent, key = this.urgentKey;
                    const waiters = this.urgentWaiters;
                    this.urgent = null;
                    this.urgentWaiters = [];
                    try {
                        await this.write(frame);
                    } catch {
                        // Envoi raté : on oublie cette consigne, sinon la même
                        // position du joystick ne serait plus jamais renvoyée.
                        if (this.lastDrive === key) this.lastDrive = "";
                    }
                    waiters.forEach((w) => w());
                    continue;
                }
                const job = this.outbox.shift();
                if (!job) break;
                try { await this.write(job.data); job.resolve(); } catch (e) { job.reject(e); }
            }
        } finally {
            this.sending = false;
        }
    }

    /** Lit une valeur (capteur, version…). null si le robot ne répond pas. */
    get(device: number, port?: number, timeoutMs = 400): Promise<Value | null> {
        const index = this.nextIndex;
        this.nextIndex = (this.nextIndex % 250) + 1;
        return new Promise((resolve) => {
            const timer = setTimeout(() => { this.pending.delete(index); resolve(null); }, timeoutMs);
            this.pending.set(index, (v) => { clearTimeout(timer); resolve(v); });
            this.send(ff55(index, 1, device, port === undefined ? [] : [port]))
                .catch(() => { clearTimeout(timer); this.pending.delete(index); resolve(null); });
        });
    }

    private run(device: number, payload: number[]) {
        return this.send(ff55(0, 2, device, payload));
    }

    private urgentKey = "";

    /**
     * l, r entre -1 et 1 (roue gauche / droite, positif = avant).
     * La promesse se résout quand la consigne est partie (ou a échoué : jamais d'erreur).
     */
    private drive(l: number, r: number): Promise<void> {
        const max = (this.speed / 100) * 255;
        const m1 = -clamp(l, -1, 1) * max;   // M1 monté à l'envers
        const m2 = clamp(r, -1, 1) * max;
        const key = `${Math.round(m1)},${Math.round(m2)}`;
        if (key === this.lastDrive) return Promise.resolve();
        this.lastDrive = key;
        this.urgent = ff55(0, 2, DEV.DUAL_MOTOR, [...int16(m1), ...int16(m2)]);
        this.urgentKey = key;
        return new Promise((resolve) => {
            this.urgentWaiters.push(resolve);
            void this.pump();
        });
    }

    private led(r: number, g: number, b: number) {
        // port 7 = carte, slot 2, index 0 = les 2 LED
        return this.run(DEV.RGBLED, [PORT.ONBOARD, 2, 0, r, g, b]);
    }

    private beep(freq = 440, ms = 200) {
        return this.run(DEV.TONE, [...int16(freq), ...int16(ms)]);
    }

    async handle(cmd: RobotCommand) {
        if (cmd.cmd !== "DANCE" && cmd.cmd !== "LED" && cmd.cmd !== "BEEP") this.danceToken++;
        switch (cmd.cmd) {
            case "JOY":  return this.drive(...mixJoystick(cmd.x, cmd.y));
            case "DIR":  return this.drive(...dirToWheels(cmd.dir));
            case "STOP": this.lastDrive = ""; return this.drive(0, 0);
            case "SPD":  this.speed = clamp(cmd.value, 0, 100); return;
            case "LED":  return cmd.on ? this.led(...hexToRgb(cmd.color)) : this.led(0, 0, 0);
            case "BEEP": return this.beep(cmd.freq, cmd.ms);
            case "DANCE": return this.dance();
            case "MODE": return; // pas de mode marche sur le mBot
        }
    }

    private async dance() {
        const token = ++this.danceToken;
        const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
        const steps: [number, number, [number, number, number], number][] = [
            [0.6, 0.6, [255, 0, 120], 523],
            [-0.8, 0.8, [0, 200, 255], 659],
            [-0.6, -0.6, [120, 255, 0], 784],
            [0.8, -0.8, [255, 160, 0], 1047],
        ];
        for (const [l, r, rgb, note] of steps) {
            if (token !== this.danceToken) return;           // interrompue par STOP/joystick
            await this.drive(l, r); await this.led(...rgb); await this.beep(note, 150);
            await wait(350);
        }
        if (token === this.danceToken) { await this.drive(0, 0); await this.led(0, 0, 0); }
    }

    start(onTelemetry: (t: Telemetry) => void, onLine: (line: string) => void) {
        this.parser.onText = onLine;
        this.polling = true;
        let tick = 0;
        // Chaque mesure est transmise dès qu'elle arrive (moins de retard pour les modes auto)
        const read = async (device: number, port: number, apply: (v: number) => Telemetry) => {
            const v = await this.get(device, port);
            if (typeof v === "number" && this.polling) onTelemetry(apply(v));
        };
        const distance = () => read(DEV.ULTRASONIC, PORT.P3, (v) => ({ distance: Math.round(v * 10) / 10 }));
        const line = () => read(DEV.LINE, PORT.P2, (v) => ({ line: v }));
        const light = () => read(DEV.LIGHT, PORT.LIGHT_ONBOARD, (v) => ({ light: Math.round(v) }));

        const loop = async () => {
            if (!this.polling) return;
            const focus = this.focus;
            if (focus === "line") {
                // suivi de ligne : la ligne à chaque tour, l'ultrason 1 tour sur 3 (obstacle sur la piste)
                await line();
                if (tick % 3 === 0) await distance();
            } else {
                await distance();
                if (focus === "all" && tick % 2 === 0) await line();
                if (focus === "all" && tick % 5 === 0) await light();
            }
            tick++;
            if (this.polling) this.pollTimer = setTimeout(loop, focus === "all" ? 120 : focus === "line" ? 15 : 40);
        };
        void loop();
    }

    setPollFocus(focus: PollFocus) { this.focus = focus; }

    async dispose() {
        this.polling = false;
        this.danceToken++;
        if (this.pollTimer) clearTimeout(this.pollTimer);
        this.lastDrive = "";
        try { await this.drive(0, 0); } catch { /* liaison déjà fermée */ }
    }
}
