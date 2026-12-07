// ─── Glisser-déposer des blocs (souris, doigt, stylet) ──────────────────────
// On n'utilise pas le glisser-déposer HTML : il ne marche pas au doigt sur
// tablette. Chaque zone où l'on peut lâcher un bloc porte un attribut
// data-drop :
//   after:<id>                → sous ce bloc
//   inside:<id>:body|body2    → dans la bouche d'un bloc C
//   slot:<id>:<case>:bool|value → dans une case (blocs ronds / pointus)
//   workspace                 → nouveau script
//   palette                   → poubelle (supprimer)

import { useCallback, useRef, useState } from "react";
import { DEFS, isValueShape } from "./catalog";
import { cloneWithNewIds, collectIds, locate, type Block } from "./model";

export type DragSource = { kind: "new"; block: Block } | { kind: "move"; id: string };

export interface DropResult {
    source: DragSource;
    target: string;
}

interface DragState {
    source: DragSource;
    preview: Block;
    ids: Set<string>;
    value: boolean;
    bool: boolean;
    hat: boolean;
    x: number;
    y: number;
    sx: number;
    sy: number;
    started: boolean;
}

export function useBlockDrag(opts: {
    findBlock: (id: string) => Block | null;
    /** Tout ce qui suit le bloc dans sa pile part avec lui. */
    chainOf: (id: string) => Block[];
    onDrop: (r: DropResult) => void;
    onTap: (source: DragSource) => void;
}) {
    const [drag, setDrag] = useState<DragState | null>(null);
    const [hot, setHot] = useState<string | null>(null);
    const ref = useRef<DragState | null>(null);
    const hotRef = useRef<string | null>(null);
    const optsRef = useRef(opts);
    optsRef.current = opts;

    const pickTarget = (d: DragState, x: number, y: number): string | null => {
        for (const el of document.elementsFromPoint(x, y)) {
            const key = (el as HTMLElement).dataset?.drop;
            if (!key) continue;
            if (key === "palette") return d.source.kind === "move" ? key : null;
            if (key === "workspace") return key;
            const [kind, id, , slotType] = key.split(":");
            if (d.ids.has(id)) continue;
            if (d.value) {
                if (kind !== "slot") continue;
                if (slotType === "bool" && !d.bool) continue;
                return key;
            }
            if (kind === "slot") continue;
            if (d.hat) continue; // un chapeau commence toujours un nouveau script
            return key;
        }
        return null;
    };

    const beginDrag = useCallback((e: React.PointerEvent, source: DragSource) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        const o = optsRef.current;
        const block = source.kind === "new" ? source.block : o.findBlock(source.id);
        if (!block) return;
        const def = DEFS[block.op];
        const chain = source.kind === "move" && !isValueShape(def.shape) ? o.chainOf(source.id) : [block];
        const d: DragState = {
            source,
            preview: block,
            ids: source.kind === "move" ? collectIds(chain) : new Set(),
            value: isValueShape(def.shape),
            bool: def.shape === "boolean",
            hat: def.shape === "hat",
            x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY,
            started: false,
        };
        ref.current = d;

        const move = (ev: PointerEvent) => {
            const cur = ref.current;
            if (!cur) return;
            cur.x = ev.clientX; cur.y = ev.clientY;
            if (!cur.started && Math.hypot(cur.x - cur.sx, cur.y - cur.sy) > 6) cur.started = true;
            if (cur.started) {
                ev.preventDefault();
                const t = pickTarget(cur, cur.x, cur.y);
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
            if (!cur.started) optsRef.current.onTap(cur.source);
            else if (target) optsRef.current.onDrop({ source: cur.source, target });
        };
        window.addEventListener("pointermove", move, { passive: false });
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", up);
    }, []);

    return { drag, hot, beginDrag };
}

/** Applique un dépôt sur une copie des scripts du sprite. */
export function applyDrop(scripts: { id: string; blocks: Block[] }[], r: DropResult, newScriptId: () => string): void {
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

    // 2. Où on le pose
    if (r.target === "workspace") {
        scripts.push({ id: newScriptId(), blocks: chain });
        return;
    }
    const [kind, id, where] = r.target.split(":");
    const loc = locate(scripts, id);
    if (!loc) { scripts.push({ id: newScriptId(), blocks: chain }); return; }
    const target = loc.kind === "stack" ? loc.list[loc.index] : (loc.parent.args[loc.arg] as Block);
    if (kind === "after" && loc.kind === "stack") {
        loc.list.splice(loc.index + 1, 0, ...chain);
    } else if (kind === "inside") {
        const key = where === "body2" ? "body2" : "body";
        target[key] = [...chain, ...(target[key] ?? [])];
    } else if (kind === "slot") {
        target.args[where] = chain[0];
    }
}
