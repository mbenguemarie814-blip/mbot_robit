// ─── Glisser-déposer des blocs (souris, doigt, stylet) ──────────────────────
// On n'utilise pas le glisser-déposer HTML : il ne marche pas au doigt sur
// tablette.
//
// Comme dans Scratch, c'est la position du BLOC qu'on tient (et pas celle du
// doigt) qui décide où il se colle : au début du glissement on relève tous les
// points d'accroche (attribut data-snap), puis on aimante le bloc au plus proche.
//   after:<id>                  → sous ce bloc
//   inside:<id>:body|body2      → dans la bouche d'un bloc C
//   before:<id>                 → au-dessus de la pile qui commence par ce bloc
//   slot:<id>:<case>:bool|value → dans une case (blocs ronds / pointus)
// Sans point d'accroche proche, le bloc reste là où on le lâche (nouveau
// script) ; lâché sur la palette (data-drop="palette"), il est supprimé.

import { useCallback, useRef, useState } from "react";
import { DEFS, isValueShape } from "./catalog";
import { cloneWithNewIds, collectIds, locate, type Block, type Script } from "./model";

export type DragSource = { kind: "new"; block: Block } | { kind: "move"; id: string };

export interface DropResult {
    source: DragSource;
    /** after:… inside:… before:… slot:… workspace ou palette */
    target: string;
    /** Coin haut-gauche du bloc lâché, en coordonnées de la zone du programme. */
    pos?: { x: number; y: number };
}

/** Distance (en pixels écran) en dessous de laquelle le bloc s'aimante. */
const SNAP = 40;

interface Snap { key: string; kind: string; x: number; y: number }

interface DragState {
    source: DragSource;
    /** Le bloc et tout ce qui le suit dans sa pile. */
    chain: Block[];
    ids: Set<string>;
    value: boolean;
    bool: boolean;
    hat: boolean;
    /** La pile se termine par un bloc sans suite (répéter indéfiniment, stop). */
    capEnd: boolean;
    /** Décalage doigt → coin haut-gauche du bloc, et hauteur de la pile (pixels écran). */
    ox: number;
    oy: number;
    h: number;
    x: number;
    y: number;
    sx: number;
    sy: number;
    started: boolean;
    snaps: Snap[];
}

export function useBlockDrag(opts: {
    findBlock: (id: string) => Block | null;
    /** Tout ce qui suit le bloc dans sa pile part avec lui. */
    chainOf: (id: string) => Block[];
    /** La zone du programme (pour placer les scripts) et son zoom. */
    canvas: () => { el: HTMLElement | null; zoom: number };
    onDrop: (r: DropResult) => void;
    onTap: (source: DragSource) => void;
}) {
    const [drag, setDrag] = useState<DragState | null>(null);
    const [hot, setHot] = useState<string | null>(null);
    const ref = useRef<DragState | null>(null);
    const hotRef = useRef<string | null>(null);
    const optsRef = useRef(opts);
    optsRef.current = opts;

    /** Relève les points d'accroche permis pour ce qu'on tient. */
    const collectSnaps = (d: DragState): Snap[] => {
        const root = optsRef.current.canvas().el;
        if (!root) return [];
        const out: Snap[] = [];
        root.querySelectorAll<HTMLElement>("[data-snap]").forEach((el) => {
            const key = el.dataset.snap!;
            const [kind, id, , slotType] = key.split(":");
            if (d.ids.has(id)) return;
            const tail = el.dataset.tail === "1";
            if (d.value) {
                if (kind !== "slot") return;
                if (slotType === "bool" && !d.bool) return;
            } else {
                if (kind === "slot") return;
                if (d.hat && kind !== "before") return; // rien au-dessus d'un chapeau
                if (d.capEnd && (kind === "before" || !tail)) return; // rien après « répéter indéfiniment »
            }
            const r = el.getBoundingClientRect();
            if (kind === "after") out.push({ key, kind, x: r.left, y: r.bottom });
            else if (kind === "slot") out.push({ key, kind, x: r.left, y: r.top + r.height / 2 });
            else out.push({ key, kind, x: r.left, y: r.top }); // inside, before
        });
        return out;
    };

    const nearest = (d: DragState): string | null => {
        const left = d.x - d.ox, top = d.y - d.oy;
        let best: string | null = null, bestD = SNAP;
        for (const s of d.snaps) {
            // Point du bloc tenu qui doit rejoindre ce point d'accroche
            const py = s.kind === "before" ? top + d.h : s.kind === "slot" ? top + d.h / 2 : top;
            const dist = Math.hypot(left - s.x, py - s.y);
            if (dist < bestD) { bestD = dist; best = s.key; }
        }
        return best;
    };

    const overKey = (x: number, y: number): "palette" | "workspace" | null => {
        for (const el of document.elementsFromPoint(x, y)) {
            const k = (el as HTMLElement).dataset?.drop;
            if (k === "palette" || k === "workspace") return k;
        }
        return null;
    };

    const beginDrag = useCallback((e: React.PointerEvent, source: DragSource) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        const o = optsRef.current;
        const block = source.kind === "new" ? source.block : o.findBlock(source.id);
        if (!block) return;
        const def = DEFS[block.op];
        const value = isValueShape(def.shape);
        const chain = source.kind === "move" && !value ? o.chainOf(source.id) : [block];
        const last = DEFS[chain.at(-1)!.op];
        const { zoom } = o.canvas();

        // Où le doigt a attrapé le bloc, et hauteur de la pile
        const el = e.currentTarget as HTMLElement;
        const r = el.getBoundingClientRect();
        let ox = e.clientX - r.left, oy = e.clientY - r.top, h = r.height;
        if (source.kind === "new") { ox *= zoom; oy *= zoom; h *= zoom; } // la palette n'est pas zoomée
        else if (chain.length > 1) {
            const lastEl = o.canvas().el?.querySelector<HTMLElement>(`[data-bid="${chain.at(-1)!.id}"]`);
            if (lastEl) h = lastEl.getBoundingClientRect().bottom - r.top;
        }

        const d: DragState = {
            source,
            chain,
            ids: source.kind === "move" ? collectIds(chain) : new Set(),
            value,
            bool: def.shape === "boolean",
            hat: def.shape === "hat",
            capEnd: last.shape === "cap" || !!last.capBottom,
            ox, oy, h,
            x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY,
            started: false,
            snaps: [],
        };
        ref.current = d;

        const move = (ev: PointerEvent) => {
            const cur = ref.current;
            if (!cur) return;
            cur.x = ev.clientX; cur.y = ev.clientY;
            if (!cur.started && Math.hypot(cur.x - cur.sx, cur.y - cur.sy) > 6) {
                cur.started = true;
                cur.snaps = collectSnaps(cur);
            }
            if (cur.started) {
                ev.preventDefault();
                const over = overKey(cur.x, cur.y);
                const t = over === "palette" ? (cur.source.kind === "move" ? "palette" : null)
                    : over === "workspace" ? (nearest(cur) ?? "workspace") : null;
                if (t !== hotRef.current) { hotRef.current = t; setHot(t); }
                setDrag({ ...cur });
            }
        };
        const up = () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
            window.removeEventListener("pointercancel", up);
            const cur = ref.current;
            ref.current = null;
            const target = hotRef.current;
            hotRef.current = null;
            setHot(null);
            setDrag(null);
            if (!cur) return;
            if (!cur.started) { optsRef.current.onTap(cur.source); return; }
            if (!target) return;
            // Coin haut-gauche du bloc, ramené dans la zone du programme (zoom compris)
            const c = optsRef.current.canvas();
            let pos: { x: number; y: number } | undefined;
            if (c.el) {
                const cr = c.el.getBoundingClientRect();
                pos = {
                    x: Math.max(0, Math.round((cur.x - cur.ox - cr.left) / c.zoom)),
                    y: Math.max(0, Math.round((cur.y - cur.oy - cr.top) / c.zoom)),
                };
            }
            optsRef.current.onDrop({ source: cur.source, target, pos });
        };
        window.addEventListener("pointermove", move, { passive: false });
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", up);
    }, []);

    return { drag, hot, beginDrag };
}

/** Applique un dépôt sur une copie des scripts du sprite. */
export function applyDrop(scripts: Script[], r: DropResult, newScriptId: () => string): void {
    // 1. Ce qu'on déplace
    let chain: Block[];
    if (r.source.kind === "new") {
        chain = [cloneWithNewIds(r.source.block)];
    } else {
        const loc = locate(scripts, r.source.id);
        if (!loc) return;
        if (loc.kind === "slot") {
            chain = [loc.parent.args[loc.arg] as Block];
            loc.parent.args[loc.arg] = "";
        } else {
            chain = loc.list.splice(loc.index);
        }
    }
    if (r.target === "palette") return; // supprimé

    const alone = () => scripts.push({ id: newScriptId(), blocks: chain, ...(r.pos ?? {}) });

    // 2. Où on le pose
    if (r.target === "workspace") { alone(); return; }
    const [kind, id, where] = r.target.split(":");
    if (kind === "before") {
        const script = scripts.find((s) => s.blocks[0]?.id === id);
        if (!script) { alone(); return; }
        script.blocks.unshift(...chain);
        if (r.pos) { script.x = r.pos.x; script.y = r.pos.y; }
        return;
    }
    const loc = locate(scripts, id);
    if (!loc) { alone(); return; }
    const target = loc.kind === "stack" ? loc.list[loc.index] : (loc.parent.args[loc.arg] as Block);
    if (kind === "after" && loc.kind === "stack") {
        loc.list.splice(loc.index + 1, 0, ...chain);
    } else if (kind === "inside") {
        const key = where === "body2" ? "body2" : "body";
        target[key] = [...chain, ...(target[key] ?? [])];
    } else if (kind === "slot") {
        target.args[where] = chain[0];
    } else {
        alone();
    }
}
