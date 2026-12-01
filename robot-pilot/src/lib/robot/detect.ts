// ─── Détection automatique du robot ─────────────────────────────────────────
// 1. Indice matériel : puce USB (VID:PID) ou profil Bluetooth.
// 2. Écoute : le mBot s'annonce tout seul (« Version: 06.01.107 ») quand on
//    ouvre le port USB, l'ESP32 WiFi envoie « OK:CONNECTED ».
// 3. Questions : FF 55 « version ? » (Makeblock) et « HELLO? » (Jeunesse),
//    répétées jusqu'à ce que quelqu'un réponde.

import type { Transport, TransportHint } from "./transports";
import { textBytes } from "./transports";
import type { RobotDriver } from "./types";
import { DEV, PORT, Ff55Parser, MakeblockDriver, ff55 } from "./drivers/makeblock";
import { JeunesseDriver, type HelloInfo } from "./drivers/jeunesse";

/** Puces USB-série courantes → ce qu'il y a probablement derrière. */
export const USB_CHIPS: Record<string, string> = {
    "1a86:7523": "CH340 (mBot, Arduino clone)",
    "1a86:55d4": "CH9102 (ESP32 DevKit)",
    "0403:6001": "FTDI FT232 (Arduino, Makeblock Orion)",
    "10c4:ea60": "CP2102 (ESP32 DevKit)",
    "2341:0043": "Arduino Uno",
    "2341:0042": "Arduino Mega",
    "2341:0058": "Arduino Nano Every",
    "303a:1001": "ESP32-C3 / S3 (USB intégré)",
};

const hex4 = (n?: number) => (n ?? 0).toString(16).padStart(4, "0");

export function describeHint(h: TransportHint): string {
    if (h.kind === "usb" && h.usbVendorId !== undefined) {
        const id = `${hex4(h.usbVendorId)}:${hex4(h.usbProductId)}`;
        return `USB ${id}${USB_CHIPS[id] ? ` — ${USB_CHIPS[id]}` : ""}`;
    }
    if (h.kind === "bluetooth") return `Bluetooth « ${h.bleName ?? "?"} » (${h.bleProfile === "makeblock" ? "module Makeblock" : "UART BLE"})`;
    return h.kind === "wifi" ? "WiFi (WebSocket)" : h.kind;
}

const PROBE_INDEX = 0xfa;
/**
 * Vérifié sur un mBot : via le module Bluetooth Makeblock, « version ? » ne
 * reçoit JAMAIS de réponse (alors qu'en USB oui). On demande donc aussi le
 * capteur de lumière de la carte, auquel le mBot répond par toutes les liaisons.
 */
const PROBE_LIGHT_INDEX = 0xfb;

/**
 * Identifie le robot derrière une liaison déjà ouverte.
 * `early` = octets reçus avant l'appel (ex. bannière de démarrage).
 * Retourne le pilote ; le flux d'octets doit ensuite être redirigé vers driver.feed().
 */
export function detectRobot(
    transport: Transport,
    early: Uint8Array[],
    setSink: (sink: (d: Uint8Array) => void) => void,
    timeoutMs = 6000,
): Promise<RobotDriver> {
    const hint = transport.hint;
    const write = (d: Uint8Array) => transport.write(d);
    const via = describeHint(hint);

    return new Promise((resolve, reject) => {
        let done = false;
        let helloSent = false;
        const parser = new Ff55Parser();
        const timers: ReturnType<typeof setTimeout>[] = [];

        const finish = (driver: RobotDriver | Error) => {
            if (done) return;
            done = true;
            timers.forEach(clearTimeout);
            if (driver instanceof Error) reject(driver);
            else resolve(driver);
        };
        const makeblock = (fw: string | undefined, how: string) =>
            finish(new MakeblockDriver(write, { firmware: fw, detectedBy: `${via} · ${how}` }));
        const jeunesse = (hello: HelloInfo | null, how: string) =>
            finish(new JeunesseDriver(write, hello, `${via} · ${how}`));

        parser.onText = (line) => {
            if (line.startsWith("Version:")) return makeblock(line.slice(8).trim(), "message de démarrage mBlock");
            if (line.startsWith("HELLO:")) {
                let info: HelloInfo | null = null;
                try { info = JSON.parse(line.slice(6)); } catch { /* JSON invalide */ }
                return jeunesse(info, "réponse à HELLO?");
            }
            if (line === "OK:CONNECTED" || line.startsWith("DIST:") || (helloSent && line === "OK")) {
                return jeunesse(null, "protocole texte (ancien firmware, sans HELLO)");
            }
        };
        parser.onFrame = (f) => {
            if (f.kind !== "value") return;
            if (f.index === PROBE_INDEX && typeof f.value === "string") makeblock(f.value, "réponse FF 55 à « version ? »");
            if (f.index === PROBE_LIGHT_INDEX && typeof f.value === "number") makeblock(undefined, "réponse FF 55 au capteur de lumière");
        };

        setSink((d) => parser.push(d));
        early.forEach((d) => parser.push(d));

        // Quelle question poser en premier ?
        const id = `${hex4(hint.usbVendorId)}:${hex4(hint.usbProductId)}`;
        const makeblockFirst = hint.bleProfile === "makeblock" || id === "1a86:7523" || id === "0403:6001";
        const helloFirst = hint.bleProfile === "nus" || id === "303a:1001";
        const askMakeblock = () => write(ff55(PROBE_INDEX, 1, DEV.VERSION))
            .then(() => write(ff55(PROBE_LIGHT_INDEX, 1, DEV.LIGHT, [PORT.LIGHT_ONBOARD])))
            .catch(() => {});
        const askHello = () => { helloSent = true; return write(textBytes("HELLO?\n")).catch(() => {}); };
        // Pas d'indice (WiFi, puce inconnue) → on pose les deux questions à chaque tour
        const ask = (i: number) =>
            makeblockFirst ? (i % 3 !== 2 ? askMakeblock() : askHello())
            : helloFirst ? (i % 3 !== 2 ? askHello() : askMakeblock())
            : askMakeblock().then(askHello);

        // Un Arduino redémarre à l'ouverture du port USB (~1,5 s de bootloader) :
        // on attend un peu, puis on repose les questions toutes les 700 ms.
        const firstDelay = hint.kind === "usb" ? 1800 : 150;
        for (let t = firstDelay, i = 0; t < timeoutMs; t += 700, i++) {
            timers.push(setTimeout(() => {
                if (done) return;
                void ask(i);
            }, t));
        }
        timers.push(setTimeout(() => finish(new Error(
            `Robot non reconnu (${via}). Il ne répond ni au protocole Makeblock ni à HELLO?. ` +
            `Vérifie le firmware et la vitesse (baud).`)), timeoutMs));
    });
}
