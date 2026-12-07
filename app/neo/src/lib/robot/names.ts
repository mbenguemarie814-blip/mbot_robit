// ─── Noms des robots (mémorisés dans le navigateur) ────────────────────────
// Le firmware d'usine du mBot ne peut pas stocker de nom : c'est donc
// l'app qui retient « ce robot-là s'appelle mbot_robit001 ».
// Clé = identité vue par l'app (type de robot + liaison).

import type { TransportHint } from "./transports";
import type { RobotInfo } from "./types";

const STORE = "robot-names";

/** Nom proposé la première fois qu'on voit un robot de ce type. */
const DEFAULT_NAMES: Record<RobotInfo["driver"], string> = {
    makeblock: "mbot_robit001",
    jeunesse: "esp32_robot001",
};

export function robotKey(driver: RobotInfo["driver"], hint: TransportHint): string {
    if (hint.kind === "usb") return `${driver}:usb:${hint.usbVendorId ?? 0}:${hint.usbProductId ?? 0}`;
    if (hint.kind === "bluetooth") return `${driver}:ble:${hint.bleName ?? "?"}`;
    return `${driver}:wifi`;
}

function load(): Record<string, string> {
    try { return JSON.parse(localStorage.getItem(STORE) ?? "{}"); } catch { return {}; }
}

export function getRobotName(key: string, driver: RobotInfo["driver"]): string {
    const names = load();
    if (names[key]) return names[key];
    // Même robot vu par une autre liaison (USB puis WiFi…) → même nom
    const sameDriver = Object.entries(names).find(([k]) => k.startsWith(`${driver}:`));
    return sameDriver?.[1] ?? DEFAULT_NAMES[driver];
}

export function setRobotName(key: string, name: string) {
    try {
        const names = load();
        names[key] = name;
        localStorage.setItem(STORE, JSON.stringify(names));
    } catch { /* stockage indisponible (navigation privée) : nom non mémorisé */ }
}
