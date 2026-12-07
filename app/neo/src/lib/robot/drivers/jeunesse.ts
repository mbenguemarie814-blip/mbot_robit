// ─── Pilote « Jeunesse » : protocole texte ligne par ligne ─────────────────
// Utilisé par notre firmware ESP32 (et tout Arduino qui l'implémente).
//
//   App → robot : JOY:x,y · DIR:F|B|L|R|S · SPD:0-100 · LED:1,RRGGBB · LED:0
//                 BEEP:freq,ms · STOP · DANCE · MODE:walk|roll · PING · HELLO?
//   Robot → app : HELLO:{json} · DIST:cm · LINE:n · OK · OK:CONNECTED
//
// PING (toutes les 250 ms) sert de « signe de vie » : le firmware coupe
// les moteurs s'il n'entend plus rien (sécurité si le WiFi/BLE tombe).

import type { Capability, RobotCommand, RobotDriver, RobotInfo, Telemetry } from "../types";

export function serializeCommand(c: RobotCommand): string {
    switch (c.cmd) {
        case "JOY":   return `JOY:${Math.round(c.x)},${Math.round(c.y)}\n`;
        case "DIR":   return `DIR:${c.dir}\n`;
        case "SPD":   return `SPD:${Math.round(Math.max(0, Math.min(100, c.value)))}\n`;
        case "LED":   return c.on ? `LED:1,${(c.color ?? "FFFFFF").replace("#", "").toUpperCase()}\n` : `LED:0\n`;
        case "BEEP":  return `BEEP:${c.freq ?? 440},${c.ms ?? 200}\n`;
        case "STOP":  return `STOP\n`;
        case "DANCE": return `DANCE\n`;
        case "MODE":  return `MODE:${c.mode}\n`;
    }
}

/** Réponse à HELLO? : {"name":"…","board":"esp32c3","fw":"1.0","caps":["drive",…]} */
export type HelloInfo = { name?: string; board?: string; fw?: string; caps?: Capability[] };

export class JeunesseDriver implements RobotDriver {
    readonly info: RobotInfo;
    private write: (d: Uint8Array) => Promise<void>;
    private text = "";
    private onTelemetry: (t: Telemetry) => void = () => {};
    private onLine: (l: string) => void = () => {};
    private heartbeat: ReturnType<typeof setInterval> | null = null;
    private enc = new TextEncoder();

    constructor(write: (d: Uint8Array) => Promise<void>, hello: HelloInfo | null, detectedBy: string) {
        this.write = write;
        this.info = {
            driver: "jeunesse",
            name: hello?.name ?? "Robot Jeunesse (ESP32)",
            board: hello?.board ?? "ESP32-C3",
            firmware: hello?.fw,
            // Sans HELLO (ancien firmware) : capacités du firmware actuel
            caps: hello?.caps ?? ["drive", "led", "distance", "dance"],
            detectedBy,
        };
    }

    feed(data: Uint8Array) {
        for (const b of data) {
            if (b === 0x0a) { this.line(this.text.trim()); this.text = ""; }
            else if (b !== 0x0d) this.text += String.fromCharCode(b);
        }
    }

    private line(l: string) {
        if (!l) return;
        if (l.startsWith("DIST:")) { const d = parseFloat(l.slice(5)); if (!isNaN(d)) this.onTelemetry({ distance: d }); return; }
        if (l.startsWith("LINE:")) { const n = parseInt(l.slice(5)); if (!isNaN(n)) this.onTelemetry({ line: n }); return; }
        if (l === "OK" || l === "PONG") return;
        this.onLine(l);
    }

    private send(s: string) { return this.write(this.enc.encode(s)); }

    handle(cmd: RobotCommand) { return this.send(serializeCommand(cmd)); }

    start(onTelemetry: (t: Telemetry) => void, onLine: (l: string) => void) {
        this.onTelemetry = onTelemetry;
        this.onLine = onLine;
        this.heartbeat = setInterval(() => { this.send("PING\n").catch(() => {}); }, 250);
    }

    async dispose() {
        if (this.heartbeat) clearInterval(this.heartbeat);
        try { await this.send("STOP\n"); } catch { /* liaison déjà fermée */ }
    }
}
