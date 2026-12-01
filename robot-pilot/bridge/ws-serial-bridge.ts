#!/usr/bin/env bun
// ─── Pont WiFi ↔ USB ────────────────────────────────────────────────────────
// Rend accessible en WiFi (WebSocket) un robot branché en USB sur ce PC :
// mBot, Arduino, ESP32… L'app s'y connecte en mode « WiFi » comme à un ESP32,
// et détecte le robot exactement comme en USB.
//
//   bun bridge/ws-serial-bridge.ts [port-série] [--port 8181] [--baud 115200] [--local]
//
//   --local : accessible seulement depuis ce PC (sinon : tout le réseau local)
//
// Le pont ne comprend aucun protocole : il recopie les octets dans les deux
// sens. Seule exception, la sécurité : quand le dernier client se déconnecte,
// il envoie un ordre d'arrêt des moteurs (FF 55 si le client parlait Makeblock,
// « STOP » sinon).

import { openSync, writeSync, createReadStream, closeSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { networkInterfaces } from "node:os";

const args = process.argv.slice(2);
const opt = (name: string, def: string) => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 ? args[i + 1] : def;
};
const device = args.find((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--")) ?? "/dev/ttyUSB0";
const wsPort = Number(opt("port", "8181"));
const baud = Number(opt("baud", "115200"));
const hostname = args.includes("--local") ? "127.0.0.1" : "0.0.0.0";

if (!existsSync(device)) {
    console.error(`❌ ${device} introuvable. Branche le robot (ls /dev/ttyUSB* /dev/ttyACM*).`);
    process.exit(1);
}

execFileSync("stty", ["-F", device, String(baud), "raw", "-echo", "-hupcl"]);
const fd = openSync(device, "r+");
const serial = createReadStream("", { fd, autoClose: false, highWaterMark: 256 });

const STOP_MAKEBLOCK = new Uint8Array([0xff, 0x55, 0x07, 0x00, 0x02, 0x05, 0, 0, 0, 0]);
const STOP_TEXT = new TextEncoder().encode("STOP\n");
let lastProtocol: "makeblock" | "text" | null = null;

type Client = { remote: string };
const clients = new Set<Bun.ServerWebSocket<Client>>();

serial.on("data", (chunk: Buffer) => {
    for (const ws of clients) ws.sendBinary(chunk);
});
serial.on("error", (e) => shutdown(`Port série perdu (${e.message})`));
serial.on("end", () => shutdown("Port série fermé (câble débranché ?)"));

const toSerial = (data: Uint8Array) => {
    try { writeSync(fd, data); } catch (e) { shutdown(`Écriture impossible : ${(e as Error).message}`); }
};

const server = Bun.serve<Client>({
    port: wsPort,
    hostname,
    fetch(req, srv) {
        const remote = srv.requestIP(req)?.address ?? "?";
        if (srv.upgrade(req, { data: { remote } })) return;
        return new Response(`Pont robot ${device} — connecte-toi en WebSocket sur ws://<ip>:${wsPort}\n`);
    },
    websocket: {
        open(ws) {
            clients.add(ws);
            console.log(`🟢 Client connecté : ${ws.data.remote} (${clients.size} au total)`);
            if (clients.size > 1) console.log("   ⚠️  Plusieurs clients pilotent le même robot.");
        },
        message(_ws, msg) {
            const data = typeof msg === "string" ? new TextEncoder().encode(msg) : new Uint8Array(msg);
            if (data[0] === 0xff && data[1] === 0x55) lastProtocol = "makeblock";
            else if (data.length && data[0] >= 0x20) lastProtocol = "text";
            toSerial(data);
        },
        close(ws) {
            clients.delete(ws);
            console.log(`🔴 Client parti : ${ws.data.remote} (${clients.size} restant)`);
            if (clients.size === 0 && lastProtocol) {
                toSerial(lastProtocol === "makeblock" ? STOP_MAKEBLOCK : STOP_TEXT);
                console.log("   🛑 Moteurs arrêtés par sécurité");
            }
        },
    },
});

function shutdown(reason: string) {
    console.log(`\n${reason}`);
    for (const ws of clients) ws.close(1011, reason);
    server.stop();
    try { closeSync(fd); } catch { /* déjà fermé */ }
    process.exit(reason.startsWith("Arrêt") ? 0 : 1);
}
process.on("SIGINT", () => shutdown("Arrêt du pont."));

const ips = Object.values(networkInterfaces()).flat()
    .filter((n) => n && n.family === "IPv4" && !n.internal).map((n) => n!.address);
console.log(`🤖 Pont WiFi ↔ USB : ${device} @ ${baud} bauds`);
console.log(`   Dans l'app, mode WiFi → IP ${hostname === "127.0.0.1" ? "localhost" : "localhost ou " + ips.join(" / ")}, port ${wsPort}`);
if (hostname !== "127.0.0.1") console.log("   ⚠️  Tout appareil de ce réseau peut piloter le robot (--local pour limiter à ce PC).");
console.log("   Ctrl+C pour arrêter.");
