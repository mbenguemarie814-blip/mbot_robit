// ─── Suivi de ligne ─────────────────────────────────────────────────────────
// Le suiveur de ligne du mBot (port 2) a 2 capteurs côte à côte, S1 à gauche
// et S2 à droite. Il renvoie une valeur 0-3 (firmware mBlock) :
//
//   0 = ⚫⚫ les 2 sur la ligne    → tout droit
//   1 = ⚫⚪ ligne sous S1 (gauche) → tourne à gauche
//   2 = ⚪⚫ ligne sous S2 (droite) → tourne à droite
//       (virage doux d'abord, de plus en plus serré si la ligne reste du
//        même côté : virage serré de la piste)
//   3 = ⚪⚪ ligne perdue          → cherche du côté où on l'a vue en dernier,
//                                     puis s'arrête au bout de 2,5 s
//
// Obstacle sur la piste (< 15 cm) → le robot s'arrête et attend qu'on l'enlève
// (il ne quitte pas la ligne pour contourner).
// Capteur muet (liaison lente, robot débranché) → arrêt.

import type { Telemetry } from "./types";
import type { AutoDriver, AutoOptions, AutoPhase, AutoState } from "./autopilot";

/** Côtés vus par les 2 capteurs : true = sur le noir. */
export function lineSensors(v: number | undefined): [boolean, boolean] | null {
    if (v === undefined || v < 0 || v > 3) return null;
    return [(v & 2) === 0, (v & 1) === 0];
}

const TICK_MS = 30;
const STALE_MS = 600;
const LOST_MS = 2500;
const OBSTACLE_CM = 15;
const RAMP_MS = 500;      // temps pour passer du virage doux au virage serré
const SOFT = 0.45;        // roue intérieure, virage doux
const HARD = -0.3;        // roue intérieure, virage serré (presque pivot)

export class LineFollower implements AutoDriver {
    private timer: ReturnType<typeof setInterval> | null = null;
    private phase: AutoPhase = "blind";
    private lastSide: -1 | 0 | 1 = 0;   // -1 = ligne vue à gauche, +1 = à droite
    private lostSince = 0;
    private sideSince = 0;
    private turns = 0;
    private lastWheels = "";
    options: AutoOptions;

    constructor(
        private drive: (l: number, r: number) => Promise<void>,
        private telemetry: () => Telemetry,
        private onState: (s: AutoState) => void,
        options: AutoOptions,
    ) {
        this.options = { ...options };
    }

    get running() { return this.timer !== null; }

    get state(): AutoState {
        return { mode: "line", phase: this.phase, avoided: this.turns, options: { ...this.options } };
    }

    start() {
        if (this.timer) return;
        this.phase = "blind";
        this.lastSide = 0;
        this.lostSince = 0;
        this.turns = 0;
        this.lastWheels = "";
        this.timer = setInterval(() => this.tick(), TICK_MS);
        this.tick();
    }

    stop() {
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
    }

    setOptions(o: Partial<AutoOptions>) {
        this.options = { ...this.options, ...o };
        this.lastWheels = "";              // nouvelle vitesse → renvoyer la consigne
        this.onState(this.state);
    }

    private wheels(l: number, r: number) {
        const sp = Math.min(1, Math.max(0.3, this.options.lineSpeed));
        const key = `${(l * sp).toFixed(2)},${(r * sp).toFixed(2)}`;
        if (key === this.lastWheels) return;
        this.lastWheels = key;
        this.drive(l * sp, r * sp).catch(() => { this.lastWheels = ""; });
    }

    private setPhase(p: AutoPhase) {
        if (p === this.phase) return;
        if ((p === "left" || p === "right") && this.phase !== p) this.turns++;
        this.phase = p;
        this.onState(this.state);
    }

    private tick() {
        const now = Date.now();
        const t = this.telemetry();

        if (t.line === undefined || !t.lineAt || now - t.lineAt > STALE_MS) {
            this.setPhase("blind");
            this.wheels(0, 0);
            return;
        }
        // Obstacle sur la piste : on attend (seulement si la mesure est récente)
        const d = t.distance;
        if (d !== undefined && d > 0 && d < OBSTACLE_CM && t.distanceAt && now - t.distanceAt < 800) {
            this.setPhase("obstacle");
            this.wheels(0, 0);
            return;
        }

        switch (t.line) {
            case 0:  // ⚫⚫
                this.lostSince = 0;
                this.setPhase("line");
                this.wheels(1, 1);
                return;
            case 1:  // ⚫⚪ ligne à gauche
            case 2: { // ⚪⚫ ligne à droite
                const side = t.line === 1 ? -1 : 1;
                this.lostSince = 0;
                if (this.phase !== (side < 0 ? "left" : "right")) this.sideSince = now;
                this.lastSide = side;
                this.setPhase(side < 0 ? "left" : "right");
                const k = Math.min(1, (now - this.sideSince) / RAMP_MS);
                const inner = Math.round((SOFT + (HARD - SOFT) * k) * 20) / 20;
                if (side < 0) this.wheels(inner, 1);
                else this.wheels(1, inner);
                return;
            }
            default: // ⚪⚪ ligne perdue
                if (!this.lostSince) this.lostSince = now;
                if (now - this.lostSince > LOST_MS) {
                    this.setPhase("lost");     // reprend tout seul si on le repose sur la ligne
                    this.wheels(0, 0);
                    return;
                }
                this.setPhase("search");
                // pivote vers le dernier côté connu (droite par défaut)
                if (this.lastSide < 0) this.wheels(-0.7, 0.7);
                else this.wheels(0.7, -0.7);
        }
    }
}
