// ─── Vocabulaire commun à tous les robots ───────────────────────────────────
// Les widgets envoient des RobotCommand ; chaque pilote les traduit
// dans le protocole de SA carte (texte ESP32, binaire FF55 Makeblock…).

export type RobotCommand =
    | { cmd: "JOY"; x: number; y: number }                    // joystick 0-255, centre 127
    | { cmd: "DIR"; dir: "F" | "B" | "L" | "R" | "S" }
    | { cmd: "SPD"; value: number }                           // 0-100 %
    | { cmd: "LED"; on: boolean; color?: string }             // couleur "#RRGGBB"
    | { cmd: "BEEP"; freq?: number; ms?: number }
    | { cmd: "STOP" }
    | { cmd: "DANCE" }
    | { cmd: "MODE"; mode: "walk" | "roll" };

/** Ce que le robot sait faire → l'app n'affiche que les widgets utiles. */
export type Capability = "drive" | "led" | "led-color" | "beep" | "distance" | "line" | "light" | "dance" | "mode";

/** Valeurs des capteurs, mises à jour en continu. */
export interface Telemetry {
    distance?: number;   // cm (-1 = pas d'écho)
    line?: number;       // 0 = 2 capteurs sur noir … 3 = 2 sur blanc
    light?: number;      // 0-1023
    /** Date.now() de la dernière mesure de distance reçue (fraîcheur, conduite auto). */
    distanceAt?: number;
    /** Date.now() de la dernière lecture du suiveur de ligne. */
    lineAt?: number;
}

export interface RobotInfo {
    driver: "makeblock" | "jeunesse";
    name: string;        // ex. « Makeblock mBot (mCore) »
    board: string;       // ex. « ATmega328P », « ESP32-C3 »
    firmware?: string;   // ex. « 06.01.107 »
    caps: Capability[];
    detectedBy: string;  // explication lisible : comment on l'a reconnu
    via?: string;        // liaison : « USB », « WiFi ws://… », « Bluetooth … »
    key?: string;        // identité mémorisée (voir names.ts)
    nickname?: string;   // nom donné par l'utilisateur, ex. « mbot_robit001 »
}

/** Capteur à lire en priorité : "distance" (contournement), "line" (suivi de ligne). */
export type PollFocus = "all" | "distance" | "line";

export interface RobotDriver {
    readonly info: RobotInfo;
    /** Reçoit les octets venant du robot. */
    feed(data: Uint8Array): void;
    handle(cmd: RobotCommand): Promise<void>;
    /** Démarre la lecture périodique des capteurs. */
    start(onTelemetry: (t: Telemetry) => void, onLine: (line: string) => void): void;
    /** Arrête les moteurs et les timers. */
    dispose(): Promise<void>;
    /** Optionnel : "distance" = lire l'ultrason le plus souvent possible (conduite auto). */
    setPollFocus?(focus: PollFocus): void;
}

// ─── Helpers partagés ───────────────────────────────────────────────────────

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Joystick (0-255) → vitesses roue gauche / droite entre -1 et 1.
 * Mixage « arcade » : on peut avancer en tournant.
 */
export function mixJoystick(x: number, y: number, deadzone = 0.12): [number, number] {
    let turn = (x - 127.5) / 127.5;
    let fwd = -(y - 127.5) / 127.5;          // haut de l'écran = avancer
    if (Math.abs(turn) < deadzone) turn = 0;
    if (Math.abs(fwd) < deadzone) fwd = 0;
    return [clamp(fwd + turn, -1, 1), clamp(fwd - turn, -1, 1)];
}

export function dirToWheels(dir: "F" | "B" | "L" | "R" | "S"): [number, number] {
    switch (dir) {
        case "F": return [1, 1];
        case "B": return [-1, -1];
        case "L": return [-1, 1];
        case "R": return [1, -1];
        default:  return [0, 0];
    }
}

export function hexToRgb(color?: string): [number, number, number] {
    const h = (color ?? "#ffffff").replace("#", "").padEnd(6, "f");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** Vitesses roue gauche / droite (-1…1) → joystick 0-255 (inverse de mixJoystick). */
export function wheelsToJoy(l: number, r: number): { x: number; y: number } {
    const fwd = (clamp(l, -1, 1) + clamp(r, -1, 1)) / 2;
    const turn = (clamp(l, -1, 1) - clamp(r, -1, 1)) / 2;
    return { x: Math.round(clamp(127.5 + turn * 127.5, 0, 255)), y: Math.round(clamp(127.5 - fwd * 127.5, 0, 255)) };
}

export { clamp };
