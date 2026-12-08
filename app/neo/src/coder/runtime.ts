// ─── Le moteur qui exécute les programmes ───────────────────────────────────
// Comme Scratch : chaque script tourne « en même temps » que les autres ;
// les boucles laissent la main à chaque tour (30 images par seconde).

import type { Block, Project, SpriteDef } from "./model";
import { robotConnection } from "@/lib/robot-connection";

export interface SpriteState {
    name: string;
    def: SpriteDef;
    costume: number;
    x: number;
    y: number;
    size: number;
    /** Direction Scratch : 90 = vers la droite, 0 = vers le haut. */
    direction: number;
    visible: boolean;
    draggable: boolean;
    say: string | null;
    sayToken: number;
}

export interface Mouse {
    x: number;
    y: number;
    down: boolean;
}

class StopThread extends Error {}

interface Thread {
    key: string;
    stopped: boolean;
    done: Promise<void>;
}

const FRAME_MS = 1000 / 30;
/** Robot relié : durée de roulage pour « avancer de 1 pas » (10 pas = 0,5 s). */
const MS_PER_STEP = 50;
/** Robot relié : durée de rotation pour 1 degré (90° ≈ 0,55 s) — à ajuster sur le vrai robot. */
const MS_PER_DEGREE = 6;
const num = (v: unknown) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
};
const isNumeric = (v: unknown) => v !== "" && v !== null && Number.isFinite(Number(v));

export class Runtime {
    sprites: SpriteState[] = [];
    vars = new Map<string, number | string>();
    hiddenVars = new Set<string>();
    mouse: Mouse = { x: 0, y: 0, down: false };
    running = false;
    /** Message affiché sous la scène (ex. « robot non connecté »). */
    hint: string | null = null;

    private project: Project;
    private gen = 0;
    private threads = new Map<string, Thread>();
    private listeners = new Set<() => void>();
    private version = 0;
    private timerStart = Date.now();

    constructor(project: Project) {
        this.project = project;
        this.reset();
    }

    /** Le code change pendant qu'on l'édite : le moteur lit toujours la dernière version. */
    setProject(p: Project) {
        const old = this.project;
        this.project = p;
        // Nouveaux sprites / costumes / variables : on met l'état à jour sans tout remettre à zéro.
        const byName = new Map(this.sprites.map((s) => [s.name, s]));
        this.sprites = p.sprites.map((def) => {
            const s = byName.get(def.name);
            if (!s) return this.freshSprite(def);
            s.def = def;
            if (s.costume >= def.costumes.length) s.costume = 0;
            return s;
        });
        for (const v of p.variables) if (!this.vars.has(v.name)) this.vars.set(v.name, v.value);
        if (old.backdrop !== p.backdrop) this.changed();
        this.changed();
    }

    private freshSprite(def: SpriteDef): SpriteState {
        return {
            name: def.name, def, costume: def.costume, x: def.x, y: def.y, size: def.size, direction: 90,
            visible: def.visible, draggable: !!def.draggable, say: null, sayToken: 0,
        };
    }

    /** Remet la scène comme au départ du projet. */
    reset() {
        this.stopAll();
        this.sprites = this.project.sprites.map((d) => this.freshSprite(d));
        this.vars = new Map(this.project.variables.map((v) => [v.name, v.value]));
        this.hiddenVars = new Set(this.project.variables.filter((v) => !v.visible).map((v) => v.name));
        this.changed();
    }

    // ── Abonnement (pour redessiner la scène) ─────────────────────────────────

    subscribe = (cb: () => void) => {
        this.listeners.add(cb);
        return () => { this.listeners.delete(cb); };
    };
    getVersion = () => this.version;
    private pending = false;
    changed() {
        this.version++;
        if (this.pending) return;
        this.pending = true;
        requestAnimationFrame(() => {
            this.pending = false;
            this.listeners.forEach((l) => l());
        });
    }

    // ── Démarrer / arrêter ────────────────────────────────────────────────────

    greenFlag() {
        this.stopAll();
        this.timerStart = Date.now();
        this.running = true;
        this.startHats((b) => b.op === "whenFlag");
        this.changed();
    }

    stopAll() {
        this.gen++;
        for (const t of this.threads.values()) t.stopped = true;
        this.threads.clear();
        for (const s of this.sprites) s.say = null;
        this.running = false;
        if (robotConnection.isConnected) robotConnection.send({ cmd: "STOP" }).catch(() => {});
        this.changed();
    }

    clickSprite(name: string) {
        this.startHats((b) => b.op === "whenClicked", name);
    }

    /** Touche un script dans la zone de code : il s'exécute une fois (comme dans Scratch). */
    runScript(spriteName: string, scriptId: string) {
        const s = this.sprites.find((x) => x.name === spriteName);
        const script = s?.def.scripts.find((x) => x.id === scriptId);
        if (!s || !script) return;
        const hat = script.blocks[0];
        const isHat = hat && ["whenFlag", "whenClicked", "whenReceive"].includes(hat.op);
        this.startThread(s, script.id, isHat ? script.blocks.slice(1) : script.blocks);
        this.running = true;
        this.changed();
    }

    isScriptRunning(spriteName: string, scriptId: string) {
        return this.threads.has(`${spriteName}:${scriptId}`);
    }

    /** Lance les scripts dont le chapeau correspond ; retourne la fin de tous. */
    private startHats(match: (hat: Block) => boolean, onlySprite?: string): Promise<void> {
        const done: Promise<void>[] = [];
        for (const s of this.sprites) {
            if (onlySprite && s.name !== onlySprite) continue;
            for (const script of s.def.scripts) {
                const hat = script.blocks[0];
                if (!hat || !match(hat)) continue;
                done.push(this.startThread(s, script.id, script.blocks.slice(1)));
            }
        }
        if (done.length) { this.running = true; this.changed(); }
        return Promise.all(done).then(() => undefined);
    }

    private startThread(sprite: SpriteState, scriptId: string, blocks: Block[]): Promise<void> {
        const key = `${sprite.name}:${scriptId}`;
        const old = this.threads.get(key);
        if (old) old.stopped = true; // comme Scratch : le script recommence
        const gen = this.gen;
        const thread: Thread = { key, stopped: false, done: Promise.resolve() };
        const ctx: Ctx = { sprite, thread, gen };
        thread.done = this.runList(blocks, ctx)
            .catch((e) => { if (!(e instanceof StopThread)) console.error("[neo] erreur dans le script", e); })
            .finally(() => {
                if (this.threads.get(key) === thread) this.threads.delete(key);
                if (this.threads.size === 0 && this.running) { this.running = false; this.changed(); }
            });
        this.threads.set(key, thread);
        return thread.done;
    }

    // ── Exécution ─────────────────────────────────────────────────────────────

    private check(ctx: Ctx) {
        if (ctx.thread.stopped || ctx.gen !== this.gen) throw new StopThread();
    }

    private async sleep(ms: number, ctx: Ctx) {
        const end = Date.now() + ms;
        do {
            await new Promise((r) => setTimeout(r, Math.min(FRAME_MS, Math.max(0, end - Date.now()))));
            this.check(ctx);
        } while (Date.now() < end);
    }

    private async frame(ctx: Ctx) {
        await new Promise((r) => setTimeout(r, FRAME_MS));
        this.check(ctx);
    }

    private async runList(list: Block[], ctx: Ctx) {
        for (const b of list) {
            this.check(ctx);
            await this.run(b, ctx);
        }
    }

    private async run(b: Block, ctx: Ctx): Promise<void> {
        const s = ctx.sprite;
        const a = (name: string) => this.value(b.args[name], ctx);
        switch (b.op) {
            // Événements
            case "broadcast": this.startHats((h) => h.op === "whenReceive" && String(h.args.msg) === String(a("msg"))); return;
            case "broadcastWait": await this.startHats((h) => h.op === "whenReceive" && String(h.args.msg) === String(a("msg"))); this.check(ctx); return;

            // Mouvement
            // Le sprite Néo EST le robot : quand le robot est relié, il fait le même
            // mouvement en vrai (et le dessin suit pendant ce temps).
            case "move": {
                const r = (s.direction * Math.PI) / 180, n = num(a("n"));
                const x0 = s.x, y0 = s.y, dx = n * Math.sin(r), dy = n * Math.cos(r);
                if (this.drivesRobot(s)) {
                    await this.robotFor(n >= 0 ? "F" : "B", Math.abs(n) * MS_PER_STEP, ctx, (k) => { s.x = x0 + dx * k; s.y = y0 + dy * k; });
                    return;
                }
                s.x += dx; s.y += dy;
                this.changed();
                return;
            }
            case "turnRight":
            case "turnLeft": {
                const deg = num(a("deg")) * (b.op === "turnRight" ? 1 : -1), d0 = s.direction;
                if (this.drivesRobot(s)) {
                    await this.robotFor(deg >= 0 ? "R" : "L", Math.abs(deg) * MS_PER_DEGREE, ctx, (k) => { s.direction = wrapDir(d0 + deg * k); });
                    return;
                }
                s.direction = wrapDir(d0 + deg);
                this.changed();
                return;
            }
            case "pointDir": s.direction = wrapDir(num(a("deg"))); this.changed(); return;
            case "goto": s.x = num(a("x")); s.y = num(a("y")); this.changed(); return;
            case "changeX": s.x += num(a("d")); this.changed(); return;
            case "changeY": s.y += num(a("d")); this.changed(); return;
            case "glide": {
                const x0 = s.x, y0 = s.y, x1 = num(a("x")), y1 = num(a("y"));
                const ms = num(a("secs")) * 1000, t0 = Date.now();
                while (Date.now() - t0 < ms) {
                    const k = (Date.now() - t0) / ms;
                    s.x = x0 + (x1 - x0) * k; s.y = y0 + (y1 - y0) * k;
                    this.changed();
                    await this.frame(ctx);
                }
                s.x = x1; s.y = y1; this.changed();
                return;
            }
            case "setDrag": s.draggable = String(a("mode")) === "glissable"; return;

            // Apparence
            case "say": s.say = String(a("text")) || null; s.sayToken++; this.changed(); return;
            case "sayFor": {
                s.say = String(a("text")) || null;
                const token = ++s.sayToken;
                this.changed();
                try {
                    await this.sleep(num(a("secs")) * 1000, ctx);
                } finally {
                    if (s.sayToken === token) { s.say = null; this.changed(); }
                }
                return;
            }
            case "switchCostume": {
                const v = a("c");
                const i = s.def.costumes.findIndex((c) => c.name === String(v));
                if (i >= 0) s.costume = i;
                else if (isNumeric(v)) s.costume = ((Math.round(num(v)) - 1) % s.def.costumes.length + s.def.costumes.length) % s.def.costumes.length;
                this.changed();
                return;
            }
            case "nextCostume": s.costume = (s.costume + 1) % s.def.costumes.length; this.changed(); return;
            case "show": s.visible = true; this.changed(); return;
            case "hide": s.visible = false; this.changed(); return;
            case "setSize": s.size = Math.max(5, num(a("s"))); this.changed(); return;

            // Contrôle
            case "wait": await this.sleep(num(a("secs")) * 1000, ctx); return;
            case "repeat": {
                const n = Math.round(num(a("n")));
                for (let i = 0; i < n; i++) {
                    await this.runList(b.body ?? [], ctx);
                    await this.frame(ctx);
                }
                return;
            }
            case "forever":
                for (;;) {
                    await this.runList(b.body ?? [], ctx);
                    await this.frame(ctx);
                }
            case "if":
                if (this.truthy(b.args.cond, ctx)) await this.runList(b.body ?? [], ctx);
                return;
            case "ifElse":
                if (this.truthy(b.args.cond, ctx)) await this.runList(b.body ?? [], ctx);
                else await this.runList(b.body2 ?? [], ctx);
                return;
            case "waitUntil":
                while (!this.truthy(b.args.cond, ctx)) await this.frame(ctx);
                return;
            case "stopScript": throw new StopThread();

            // Capteurs
            case "resetTimer": this.timerStart = Date.now(); return;

            // Variables
            case "setVar": this.setVar(String(a("v")), a("value")); return;
            case "changeVar": {
                const name = String(a("v"));
                this.setVar(name, num(this.vars.get(name)) + num(a("value")));
                return;
            }
            case "showVar": this.hiddenVars.delete(String(a("v"))); this.changed(); return;
            case "hideVar": this.hiddenVars.add(String(a("v"))); this.changed(); return;

            // Robot
            case "robotGo": {
                const dir = String(a("dir")) as "F" | "B" | "L" | "R";
                if (!this.robot({ cmd: "DIR", dir })) return;
                try {
                    await this.sleep(num(a("secs")) * 1000, ctx);
                } finally {
                    this.robot({ cmd: "DIR", dir: "S" });
                }
                return;
            }
            case "robotStart": this.robot({ cmd: "DIR", dir: String(a("dir")) as "F" | "B" | "L" | "R" }); return;
            case "robotStop": this.robot({ cmd: "DIR", dir: "S" }); return;
            case "robotSpeed": this.robot({ cmd: "SPD", value: Math.max(0, Math.min(100, num(a("v")))) }); return;
            case "robotLed": this.robot({ cmd: "LED", on: String(a("on")) === "1", color: "#00ff66" }); return;
            case "robotDance": this.robot({ cmd: "DANCE" }); return;
        }
    }

    /** Le sprite Néo pilote le vrai robot quand celui-ci est relié. */
    private drivesRobot(s: SpriteState): boolean {
        return s.name === "Néo" && robotConnection.isConnected;
    }

    /** Fait rouler le robot dans une direction pendant `ms`, en animant le dessin. */
    private async robotFor(dir: "F" | "B" | "L" | "R", ms: number, ctx: Ctx, step: (k: number) => void) {
        robotConnection.send({ cmd: "DIR", dir }).catch(() => {});
        const t0 = Date.now();
        try {
            while (Date.now() - t0 < ms) {
                step((Date.now() - t0) / ms);
                this.changed();
                await this.frame(ctx);
            }
            step(1);
            this.changed();
        } finally {
            robotConnection.send({ cmd: "DIR", dir: "S" }).catch(() => {});
        }
    }

    private robot(cmd: Parameters<typeof robotConnection.send>[0]): boolean {
        if (!robotConnection.isConnected) {
            this.hint = "Le robot n'est pas connecté : va dans « Connecter » pour le relier.";
            this.changed();
            return false;
        }
        robotConnection.send(cmd).catch(() => {});
        return true;
    }

    setVar(name: string, value: unknown) {
        if (!name) return;
        const v = typeof value === "number" ? value : isNumeric(value) ? Number(value) : String(value ?? "");
        this.vars.set(name, v);
        this.changed();
    }

    // ── Valeurs des cases ─────────────────────────────────────────────────────

    private truthy(arg: Block | string | undefined, ctx: Ctx): boolean {
        if (arg === undefined || arg === "") return false;
        const v = this.value(arg, ctx);
        return v === true || v === "true";
    }

    private value(arg: Block | string | undefined, ctx: Ctx): number | string | boolean {
        if (arg === undefined) return "";
        if (typeof arg === "string") return arg;
        const s = ctx.sprite;
        const a = (name: string) => this.value(arg.args[name], ctx);
        switch (arg.op) {
            case "xPos": return Math.round(s.x);
            case "yPos": return Math.round(s.y);
            case "costumeNumber": return s.costume + 1;
            case "mouseDistance": return Math.round(Math.hypot(this.mouse.x - s.x, this.mouse.y - s.y) * 100) / 100;
            case "mouseDown": return this.mouse.down;
            case "mouseX": return Math.round(this.mouse.x);
            case "mouseY": return Math.round(this.mouse.y);
            case "timer": return Math.round((Date.now() - this.timerStart) / 100) / 10;
            case "touching": {
                const other = this.sprites.find((o) => o.name === String(a("s")));
                return !!other && other !== s && this.overlap(s, other);
            }
            case "touchingMouse": return this.contains(s, this.mouse.x, this.mouse.y);
            case "lt": return compare(a("a"), a("b")) < 0;
            case "gt": return compare(a("a"), a("b")) > 0;
            case "eq": return compare(a("a"), a("b")) === 0;
            case "and": return this.truthy(arg.args.a, ctx) && this.truthy(arg.args.b, ctx);
            case "or": return this.truthy(arg.args.a, ctx) || this.truthy(arg.args.b, ctx);
            case "not": return !this.truthy(arg.args.a, ctx);
            case "add": return num(a("a")) + num(a("b"));
            case "sub": return num(a("a")) - num(a("b"));
            case "random": {
                const lo = num(a("a")), hi = num(a("b"));
                const [min, max] = lo <= hi ? [lo, hi] : [hi, lo];
                if (Number.isInteger(min) && Number.isInteger(max)) return min + Math.floor(Math.random() * (max - min + 1));
                return min + Math.random() * (max - min);
            }
            case "varGet": return this.vars.get(String(arg.args.v)) ?? 0;
            case "robotDistance": return robotConnection.telemetry.distance ?? -1;
            case "robotConnected": return robotConnection.isConnected;
        }
        return "";
    }

    // ── Géométrie (coordonnées Scratch : centre = 0,0, y vers le haut) ────────

    /** Rectangle du sprite : gauche, droite, bas, haut. */
    box(s: SpriteState) {
        const c = s.def.costumes[s.costume];
        const k = s.size / 100;
        const cx = c.cx ?? c.w / 2, cy = c.cy ?? c.h / 2;
        const left = s.x - cx * k, top = s.y + cy * k;
        return { left, right: left + c.w * k, top, bottom: top - c.h * k };
    }

    private overlap(a: SpriteState, b: SpriteState) {
        if (!a.visible || !b.visible) return false;
        const p = this.box(a), q = this.box(b);
        return p.left < q.right && p.right > q.left && p.bottom < q.top && p.top > q.bottom;
    }

    contains(s: SpriteState, x: number, y: number) {
        if (!s.visible) return false;
        const p = this.box(s);
        return x >= p.left && x <= p.right && y >= p.bottom && y <= p.top;
    }
}

interface Ctx {
    sprite: SpriteState;
    thread: Thread;
    gen: number;
}

/** Direction ramenée entre -179 et 180, comme Scratch. */
function wrapDir(d: number) {
    const r = ((d + 179) % 360 + 360) % 360 - 179;
    return r;
}

/** Comparaison à la Scratch : en nombres si possible, sinon en texte sans majuscules. */
function compare(a: unknown, b: unknown): number {
    if (isNumeric(a) && isNumeric(b)) return Number(a) - Number(b);
    if (typeof a === "boolean" || typeof b === "boolean") return String(a) === String(b) ? 0 : 1;
    const x = String(a).toLowerCase(), y = String(b).toLowerCase();
    return x < y ? -1 : x > y ? 1 : 0;
}
