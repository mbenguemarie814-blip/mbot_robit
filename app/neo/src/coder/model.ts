// ─── Modèle d'un projet Néo (inspiré de Scratch, en plus simple) ────────────
// Un projet = une scène + des sprites ; chaque sprite a des costumes et des
// scripts ; un script = une pile de blocs qui commence (en général) par un
// chapeau « quand … ».

/** Valeur d'une case de bloc : du texte tapé, ou un bloc rond / pointu. */
export type Arg = string | Block;

export interface Block {
    id: string;
    op: string;
    args: Record<string, Arg>;
    /** Blocs dans la « bouche » d'un bloc C (répéter, si…). */
    body?: Block[];
    /** Deuxième bouche (« sinon »). */
    body2?: Block[];
}

export interface Script {
    id: string;
    blocks: Block[];
    /** Position dans la zone du programme (absente : rangé automatiquement). */
    x?: number;
    y?: number;
}

export interface Costume {
    name: string;
    src?: string;
    emoji?: string;
    /** Taille en unités de scène (480 × 360). */
    w: number;
    h: number;
    /** Centre du costume (défaut : le milieu), comme le « centre de rotation » Scratch. */
    cx?: number;
    cy?: number;
}

export interface SpriteDef {
    name: string;
    costumes: Costume[];
    costume: number;
    x: number;
    y: number;
    size: number;
    visible: boolean;
    draggable?: boolean;
    scripts: Script[];
}

export interface VarDef {
    name: string;
    value: number | string;
    /** Afficher le compteur sur la scène. */
    visible: boolean;
    slider?: { min: number; max: number };
}

export type Theme = "jardin" | "poubelle" | "libre";
export type Status = "nouveau" | "en cours" | "terminé";

export interface Project {
    id: string;
    title: string;
    theme: Theme;
    seance?: number;
    thumb?: string;
    backdrop: string;
    sprites: SpriteDef[];
    variables: VarDef[];
    status: Status;
    updatedAt: number;
}

let counter = 0;
export function uid(): string {
    counter = (counter + 1) % 1e6;
    return Date.now().toString(36) + "-" + counter.toString(36) + "-" + Math.random().toString(36).slice(2, 6);
}

/** Fabrique un bloc. */
export function B(op: string, args: Record<string, Arg> = {}, body?: Block[], body2?: Block[]): Block {
    const b: Block = { id: uid(), op, args };
    if (body) b.body = body;
    if (body2) b.body2 = body2;
    return b;
}

export function S(...blocks: Block[]): Script {
    return { id: uid(), blocks };
}

// ─── Parcours de l'arbre des blocs ──────────────────────────────────────────

export type Location =
    | { kind: "stack"; list: Block[]; index: number }
    | { kind: "slot"; parent: Block; arg: string };

/** Où se trouve le bloc `id` : dans une pile (liste + position) ou dans une case. */
export function locate(scripts: Script[], id: string): Location | null {
    const inBlock = (b: Block): Location | null => {
        for (const [arg, v] of Object.entries(b.args)) {
            if (typeof v === "string") continue;
            if (v.id === id) return { kind: "slot", parent: b, arg };
            const r = inBlock(v);
            if (r) return r;
        }
        for (const list of [b.body, b.body2]) {
            if (!list) continue;
            const r = inList(list);
            if (r) return r;
        }
        return null;
    };
    const inList = (list: Block[]): Location | null => {
        for (let i = 0; i < list.length; i++) {
            if (list[i].id === id) return { kind: "stack", list, index: i };
            const r = inBlock(list[i]);
            if (r) return r;
        }
        return null;
    };
    for (const s of scripts) {
        const r = inList(s.blocks);
        if (r) return r;
    }
    return null;
}

export function findBlock(scripts: Script[], id: string): Block | null {
    const loc = locate(scripts, id);
    if (!loc) return null;
    if (loc.kind === "stack") return loc.list[loc.index];
    return loc.parent.args[loc.arg] as Block;
}

/** Tous les identifiants d'un bloc et de ce qu'il contient. */
export function collectIds(blocks: Block[], out = new Set<string>()): Set<string> {
    for (const b of blocks) {
        out.add(b.id);
        for (const v of Object.values(b.args)) if (typeof v !== "string") collectIds([v], out);
        if (b.body) collectIds(b.body, out);
        if (b.body2) collectIds(b.body2, out);
    }
    return out;
}

/** Copie profonde avec de nouveaux identifiants. */
export function cloneWithNewIds(b: Block): Block {
    const args: Record<string, Arg> = {};
    for (const [k, v] of Object.entries(b.args)) args[k] = typeof v === "string" ? v : cloneWithNewIds(v);
    return {
        id: uid(),
        op: b.op,
        args,
        ...(b.body ? { body: b.body.map(cloneWithNewIds) } : {}),
        ...(b.body2 ? { body2: b.body2.map(cloneWithNewIds) } : {}),
    };
}

// ─── Place des scripts dans la zone du programme ───────────────────────────

/** Hauteur approximative d'une pile (pour ranger les scripts sans position). */
export function estimateHeight(blocks: Block[], shapeOf: (op: string) => string | undefined): number {
    let h = 0;
    for (const b of blocks) {
        const shape = shapeOf(b.op);
        if (shape === "hat") h += 50;
        else if (shape === "c" || shape === "c2") {
            h += 38 + Math.max(32, estimateHeight(b.body ?? [], shapeOf)) + 20;
            if (shape === "c2") h += 28 + Math.max(32, estimateHeight(b.body2 ?? [], shapeOf));
        } else h += 36;
    }
    return h;
}

/** Position de chaque script : la sienne, ou rangé sous les autres. */
export function placeScripts(scripts: Script[], shapeOf: (op: string) => string | undefined): { x: number; y: number; h: number }[] {
    const GAP = 28;
    let next = 16;
    for (const s of scripts) if (s.y !== undefined) next = Math.max(next, s.y + estimateHeight(s.blocks, shapeOf) + GAP);
    return scripts.map((s) => {
        const h = estimateHeight(s.blocks, shapeOf);
        if (s.x !== undefined && s.y !== undefined) return { x: s.x, y: s.y, h };
        const p = { x: 16, y: next, h };
        next += h + GAP;
        return p;
    });
}

/** Enlève les scripts vides. */
export function cleanScripts(scripts: Script[]): Script[] {
    return scripts.filter((s) => s.blocks.length > 0);
}

/** Tous les noms de messages utilisés dans le projet. */
export function messagesOf(p: Project): string[] {
    const set = new Set<string>();
    const walk = (b: Block) => {
        if (b.op === "whenReceive" || b.op === "broadcast" || b.op === "broadcastWait") {
            const m = b.args.msg;
            if (typeof m === "string" && m) set.add(m);
        }
        for (const v of Object.values(b.args)) if (typeof v !== "string") walk(v);
        b.body?.forEach(walk);
        b.body2?.forEach(walk);
    };
    p.sprites.forEach((s) => s.scripts.forEach((sc) => sc.blocks.forEach(walk)));
    return [...set];
}
