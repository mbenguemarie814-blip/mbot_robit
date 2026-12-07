// ─── Pilote auto : contourne les obstacles sans s'arrêter ──────────────────
// Fonctionne avec tout robot qui sait rouler ("drive") et mesurer une
// distance ("distance") : l'ultrason du mBot, ou DIST: d'un ESP32.
//
//  TOUT DROIT ──(obstacle < distance de contournement)──► CONTOURNE (virage en roulant,
//      ▲                                                  d'autant plus serré que l'obstacle est proche)
//      │                                                         │ voie libre (+0,3 s de virage
//      │                                                         ▼  pour dégager le corps du robot)
//      └──(cap retrouvé)── REPREND SA DIRECTION ◄──(0,9 s)── PASSE À CÔTÉ (tout droit)
//
// Le capteur ne regarde que devant : pour revenir dans sa direction de départ,
// le robot ESTIME de combien il a tourné (cap) à partir des consignes de roues
// envoyées, puis tourne d'autant dans l'autre sens.
//
// Sécurités : obstacle à moins de 12 cm → marche arrière en courbe (sans arrêt) ;
// distance plus mise à jour (capteur muet, liaison lente) → arrêt (« AVEUGLE »).
// La vitesse maximale reste celle du widget Vitesse.

import type { Telemetry } from "./types";

/** Modes automatiques : contourner les obstacles, ou suivre une ligne noire (linefollow.ts). */
export type AutoMode = "obstacle" | "line";

export type AutoPhase =
    // contournement d'obstacles
    | "cruise" | "avoid" | "pass" | "return" | "rescue"
    // suivi de ligne
    | "line" | "left" | "right" | "search" | "lost" | "obstacle"
    // commun : capteur muet → arrêt
    | "blind";

export interface AutoOptions {
    /** Contournement : en dessous, le robot commence à contourner (cm). */
    avoidCm: number;
    /** Suivi de ligne : part de la vitesse du widget Vitesse (0,3 … 1). */
    lineSpeed: number;
}

export interface AutoState {
    mode: AutoMode;
    phase: AutoPhase;
    /** Obstacles contournés (mode obstacle) ou virages pris (mode ligne). */
    avoided: number;
    options: AutoOptions;
}

export const DEFAULT_AUTO: AutoOptions = { avoidCm: 35, lineSpeed: 0.6 };

/** Ce que la connexion attend d'un mode automatique. */
export interface AutoDriver {
    readonly running: boolean;
    readonly state: AutoState;
    start(): void;
    stop(): void;
    setOptions(o: Partial<AutoOptions>): void;
}

const TICK_MS = 50;
const STALE_MS = 800;     // distance plus vieille que ça → arrêt
const HARD_CM = 12;       // trop près pour passer en roulant → marche arrière en courbe
const RESCUE_MS = 450;
const EXTRA_MS = 300;     // le capteur ne voit plus l'obstacle, mais le corps du robot pas
                          // encore dégagé → on continue le virage encore un peu
const PASS_MS = 900;      // tout droit après le contournement, pour longer l'obstacle
const CLEAR_MARGIN = 8;   // cm au-dessus de avoidCm pour considérer la voie libre (évite d'hésiter)
const HEADING_EPS = 0.03; // cap considéré comme retrouvé
const HEADING_MAX = 1.6;  // a tourné vraiment beaucoup (coin, cul-de-sac) → on garde la nouvelle direction

export class Autopilot implements AutoDriver {
    private timer: ReturnType<typeof setInterval> | null = null;
    private phase: AutoPhase = "blind";
    private until = 0;
    private side: 1 | -1 = 1;          // +1 = contourne par la droite, -1 = par la gauche
    /** Cap estimé par rapport au départ : + = a tourné à droite. Unité ≈ secondes de pivot. */
    private heading = 0;
    private lastTick = 0;
    private cur: [number, number] = [0, 0];
    private avoided = 0;
    private lastWheels = "";
    private clearAt = 0;
    options: AutoOptions;

    constructor(
        /** Envoie la consigne roues gauche / droite (-1…1). */
        private drive: (l: number, r: number) => Promise<void>,
        private telemetry: () => Telemetry,
        private onState: (s: AutoState) => void,
        options: AutoOptions = DEFAULT_AUTO,
    ) {
        this.options = { ...options };
    }

    get running() { return this.timer !== null; }

    get state(): AutoState {
        return { mode: "obstacle", phase: this.phase, avoided: this.avoided, options: { ...this.options } };
    }

    start() {
        if (this.timer) return;
        this.phase = "blind";
        this.avoided = 0;
        this.heading = 0;
        this.cur = [0, 0];
        this.lastWheels = "";
        this.clearAt = 0;
        this.lastTick = Date.now();
        this.timer = setInterval(() => this.tick(), TICK_MS);
        this.tick();
    }

    /** Arrête la boucle (n'envoie PAS stop : c'est l'appelant qui décide). */
    stop() {
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
    }

    setOptions(o: Partial<AutoOptions>) {
        this.options = { ...this.options, ...o };
        this.onState(this.state);
    }

    private wheels(l: number, r: number) {
        this.cur = [l, r];
        const key = `${l.toFixed(2)},${r.toFixed(2)}`;
        if (key === this.lastWheels) return;
        this.lastWheels = key;
        this.drive(l, r).catch(() => { this.lastWheels = ""; });
    }

    private setPhase(p: AutoPhase) {
        if (p === this.phase) return;
        this.phase = p;
        this.onState(this.state);
    }

    /** Roues pour un virage du côté `dir` (+1 droite) : roue extérieure `outer`, intérieure `inner`. */
    private arc(dir: number, outer: number, inner: number) {
        if (dir > 0) this.wheels(outer, inner);
        else this.wheels(inner, outer);
    }

    private tick() {
        const now = Date.now();
        // Cap estimé : rotation ∝ (roue gauche − roue droite), aussi en marche arrière
        this.heading += ((this.cur[0] - this.cur[1]) / 2) * ((now - this.lastTick) / 1000);
        this.lastTick = now;
        if (Math.abs(this.heading) > HEADING_MAX) this.heading = 0;

        const t = this.telemetry();
        if (t.distance === undefined || !t.distanceAt || now - t.distanceAt > STALE_MS) {
            this.setPhase("blind");
            this.wheels(0, 0);
            return;
        }
        // -1 / 0 = pas d'écho (rien devant). Le mBot renvoie 400 cm dans ce cas.
        const d = t.distance <= 0 ? Infinity : t.distance;
        const { avoidCm } = this.options;

        // Marche arrière en cours : on la termine
        if (this.phase === "rescue" && now < this.until) return;

        // Beaucoup trop près : impossible de passer en roulant → recule en tournant
        if (d < HARD_CM) {
            if (this.phase !== "avoid" && this.phase !== "rescue") { this.avoided++; this.chooseSide(); }
            this.until = now + RESCUE_MS;
            this.setPhase("rescue");
            // en reculant, roue du côté choisi plus lente → l'avant pivote vers ce côté
            if (this.side > 0) this.wheels(-0.3, -0.8);
            else this.wheels(-0.8, -0.3);
            return;
        }

        // Obstacle en vue : virage en roulant, plus serré quand il se rapproche
        const inAvoid = this.phase === "avoid" || this.phase === "rescue";
        if (d < avoidCm || (inAvoid && d < avoidCm + CLEAR_MARGIN)) {
            if (!inAvoid) { this.avoided++; this.chooseSide(); }
            this.setPhase("avoid");
            this.clearAt = 0;
            const k = Math.min(1, Math.max(0, (avoidCm - d) / (avoidCm - HARD_CM)));
            const inner = Math.round((0.5 - 1.1 * k) * 20) / 20; // 0.5 → -0.6 (presque pivot)
            this.arc(this.side, 0.9, inner);
            return;
        }

        // Voie libre
        switch (this.phase) {
            case "avoid":
                if (!this.clearAt) this.clearAt = now;
                if (now - this.clearAt < EXTRA_MS) return;   // garde le même virage
                this.clearAt = 0;
                this.until = now + PASS_MS;
                this.setPhase("pass");
                this.wheels(1, 1);
                return;
            case "rescue":
                this.until = now + PASS_MS;
                this.setPhase("pass");
                this.wheels(1, 1);
                return;
            case "pass":
                this.wheels(1, 1);
                if (now >= this.until) this.setPhase(Math.abs(this.heading) > HEADING_EPS ? "return" : "cruise");
                return;
            case "return":
                if (Math.abs(this.heading) <= HEADING_EPS) {
                    this.heading = 0;
                    this.setPhase("cruise");
                    this.wheels(1, 1);
                } else {
                    this.arc(-Math.sign(this.heading), 1, 0.45);
                }
                return;
            default: // cruise, blind
                this.setPhase("cruise");
                this.wheels(1, 1);
        }
    }

    /** Côté de contournement : on continue du même côté si on n'a pas encore repris le cap. */
    private chooseSide() {
        if (Math.abs(this.heading) > HEADING_EPS) this.side = this.heading > 0 ? 1 : -1;
        else this.side = Math.random() < 0.5 ? 1 : -1;
    }
}
