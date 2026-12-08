// ─── Dessin des blocs (palette et zone de code) ─────────────────────────────

import { createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import { Flag, RotateCw } from "lucide-react";
import type { Block, Project, SpriteDef } from "./model";
import { messagesOf } from "./model";
import { CAT_COLOR, DEFS, DIR_OPTIONS, parseLabel, type ArgKind, type BlockDef } from "./catalog";
import { ARM, C_MIN_W, HAT_BUMP, cPath, hatPath, stackPath, strokeOf } from "./shapes";

export interface EditorApi {
    project: Project;
    sprite: SpriteDef;
    /** Dans la palette, les blocs sont des modèles : pas de saisie. */
    palette?: boolean;
    hot: string | null;
    dragging: Set<string>;
    setArg: (blockId: string, arg: string, value: string) => void;
    beginDrag: (e: React.PointerEvent, source: { kind: "new"; block: Block } | { kind: "move"; id: string }) => void;
    newVariable: () => string | null;
    newMessage: () => string | null;
}

export const EditorCtx = createContext<EditorApi | null>(null);
const useEditor = () => useContext(EditorCtx)!;

/**
 * Une pile de blocs. `top` : c'est le début d'un script ; on peut alors coller
 * des blocs au-dessus (sauf si elle commence par un chapeau).
 */
export function BlockList({ blocks, ghost, top = false }: { blocks: Block[]; ghost?: boolean; top?: boolean }) {
    const ed = useEditor();
    const first = blocks[0];
    const canBefore = top && !ed.palette && first && DEFS[first.op]?.shape !== "hat";
    const ghostBefore = canBefore && ed.hot === `before:${first.id}`;
    return (
        <div className="flex flex-col items-start" {...(canBefore ? { "data-snap": `before:${first.id}` } : {})}>
            {(ghost || ghostBefore) && <div className="drop-ghost" />}
            {blocks.map((b, i) => <BlockView key={b.id} block={b} last={i === blocks.length - 1} />)}
        </div>
    );
}

export function BlockView({ block, last = true }: { block: Block; last?: boolean }) {
    const ed = useEditor();
    const def = DEFS[block.op];
    if (!def) return <div className="blk blk-r bg-slate-400 px-3 py-1.5">bloc inconnu : {block.op}</div>;
    const color = CAT_COLOR[def.cat];
    const faded = ed.dragging.has(block.id) ? "opacity-40" : "";
    // Point d'accroche (voir useBlockDrag) ; data-tail : rien ne suit ce point
    const snap = (key: string, tail: boolean) => (ed.palette ? {} : { "data-snap": key, "data-tail": tail ? "1" : "0" });
    const ghostAfter = !ed.palette && ed.hot === `after:${block.id}`;

    const onDown = (e: React.PointerEvent) => {
        if ((e.target as HTMLElement).closest("input,select")) return;
        e.stopPropagation();
        ed.beginDrag(e, ed.palette ? { kind: "new", block } : { kind: "move", id: block.id });
    };

    if (def.shape === "reporter" || def.shape === "boolean") {
        const isBool = def.shape === "boolean";
        return (
            <span
                onPointerDown={onDown}
                data-bid={block.id}
                className={`blk blk-r inline-flex items-center gap-1 py-1 ${isBool ? "px-4" : "px-2.5 rounded-full"} ${faded} cursor-grab align-middle`}
                style={{
                    background: color,
                    clipPath: isBool ? "polygon(0 50%, 12px 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 12px 100%)" : undefined,
                    borderRadius: isBool ? 0 : undefined,
                }}
            >
                <Label block={block} def={def} />
            </span>
        );
    }

    if (def.shape === "c" || def.shape === "c2") {
        return (
            <>
                <CBlock block={block} def={def} color={color} faded={faded} onDown={onDown}
                    afterSnap={def.capBottom ? {} : snap(`after:${block.id}`, last)}
                    bodySnap={snap(`inside:${block.id}:body`, !block.body?.length)}
                    body2Snap={snap(`inside:${block.id}:body2`, !block.body2?.length)}
                    ghost1={!ed.palette && ed.hot === `inside:${block.id}:body`}
                    ghost2={!ed.palette && ed.hot === `inside:${block.id}:body2`}
                />
                {ghostAfter && <div className="drop-ghost" />}
            </>
        );
    }

    return (
        <>
            <StackBlock block={block} def={def} color={color} faded={faded} onDown={onDown}
                afterSnap={def.shape === "cap" ? {} : snap(`after:${block.id}`, last)} />
            {ghostAfter && <div className="drop-ghost" />}
        </>
    );
}

// ─── Forme SVG d'une seule pièce, mesurée sur le contenu ────────────────────

/** Relit la taille du bloc à chaque changement (texte tapé, blocs ajoutés dans un C…). */
function useMeasure<T>(ref: React.RefObject<HTMLElement | null>, read: (el: HTMLElement) => T): T | null {
    const [v, setV] = useState<T | null>(null);
    const readRef = useRef(read);
    readRef.current = read;
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        const update = () => setV((prev) => {
            const next = readRef.current(el);
            return prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
        });
        update();
        const ro = new ResizeObserver(update);
        ro.observe(el);
        for (const c of el.children) ro.observe(c);
        return () => ro.disconnect();
    }, [ref]);
    return v;
}

function Shape({ d, color }: { d: string; color: string }) {
    return (
        <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width="1" height="1" aria-hidden>
            <path d={d} fill={color} stroke={strokeOf(color)} strokeWidth={1} strokeLinejoin="round" />
        </svg>
    );
}

type SnapAttrs = { "data-snap"?: string; "data-tail"?: string };

function StackBlock({ block, def, color, faded, onDown, afterSnap }: {
    block: Block; def: BlockDef; color: string; faded: string; onDown: (e: React.PointerEvent) => void; afterSnap: SnapAttrs;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const size = useMeasure(ref, (el) => ({ w: el.offsetWidth, h: el.offsetHeight }));
    const isHat = def.shape === "hat";
    const d = size ? (isHat ? hatPath(size.w, size.h) : stackPath(size.w, size.h, { bottom: def.shape !== "cap" })) : "";
    return (
        <div
            ref={ref}
            onPointerDown={onDown}
            data-bid={block.id}
            {...afterSnap}
            className={`blk relative flex flex-nowrap items-center px-3 cursor-grab ${isHat ? "min-h-12 min-w-[100px]" : "min-h-9 min-w-14"} ${faded}`}
            style={isHat ? { paddingTop: HAT_BUMP } : undefined}
        >
            <Shape d={d} color={color} />
            <span className="relative flex flex-nowrap items-center gap-1.5"><Label block={block} def={def} /></span>
        </div>
    );
}

function CBlock({ block, def, color, faded, onDown, afterSnap, bodySnap, body2Snap, ghost1, ghost2 }: {
    block: Block; def: BlockDef; color: string; faded: string; onDown: (e: React.PointerEvent) => void;
    afterSnap: SnapAttrs; bodySnap: SnapAttrs; body2Snap: SnapAttrs; ghost1: boolean; ghost2: boolean;
}) {
    const ref = useRef<HTMLDivElement>(null);
    // Les barres pleines (haut, « sinon », bas) et leur position ; entre elles, les bouches
    const m = useMeasure(ref, (el) => {
        const bars = [...el.querySelectorAll<HTMLElement>(":scope > [data-bar]")].map((b) => ({ y: b.offsetTop, h: b.offsetHeight }));
        const top = el.querySelector<HTMLElement>(":scope > [data-bar='top']");
        return { w: Math.max(C_MIN_W, top?.offsetWidth ?? C_MIN_W), bars };
    });
    const w = m?.w ?? C_MIN_W;
    const d = m && m.bars.length >= 2 ? cPath(w, m.bars, { bottom: !def.capBottom }) : "";
    const mouth = (list: Block[] | undefined, attrs: SnapAttrs, ghost: boolean) => (
        <div className="relative" style={{ paddingLeft: ARM }}>
            <div className="min-h-6 min-w-24" {...attrs}><BlockList blocks={list ?? []} ghost={ghost} /></div>
        </div>
    );
    return (
        <div ref={ref} className={`blk relative flex flex-col items-start cursor-grab ${faded}`} onPointerDown={onDown} data-bid={block.id}>
            <Shape d={d} color={color} />
            <div data-bar="top" className="relative flex min-h-[34px] flex-nowrap items-center gap-1.5 px-3" style={{ minWidth: C_MIN_W }}>
                <Label block={block} def={def} />
            </div>
            {mouth(block.body, bodySnap, ghost1)}
            {def.shape === "c2" && (
                <>
                    <div data-bar="else" className="relative flex min-h-7 items-center px-3" style={{ width: w }}>{def.label2}</div>
                    {mouth(block.body2, body2Snap, ghost2)}
                </>
            )}
            <div data-bar="bottom" {...afterSnap} className="relative flex h-6 items-center justify-end pr-2" style={{ width: w }}>
                {def.capBottom && <RotateCw className="size-3.5" />}
            </div>
        </div>
    );
}

function Label({ block, def }: { block: Block; def: BlockDef }) {
    return (
        <>
            {parseLabel(def.label).map((p, i) => {
                if ("text" in p) return <span key={i}>{p.text.trim()}</span>;
                if ("flag" in p) return <Flag key={i} className="size-4 fill-green-500 text-green-700" />;
                return <ArgSlot key={i} block={block} arg={p.arg} kind={p.kind} def={def} />;
            })}
        </>
    );
}

function ArgSlot({ block, arg, kind, def }: { block: Block; arg: string; kind: ArgKind; def: BlockDef }) {
    const ed = useEditor();
    const value = block.args[arg] ?? def.defaults?.[arg] ?? "";
    const slotKey = `slot:${block.id}:${arg}:${kind === "bool" ? "bool" : "value"}`;
    const dropAttr = ed.palette ? {} : { "data-snap": slotKey };
    const hot = !ed.palette && ed.hot === slotKey ? "drop-hot" : "";

    if (typeof value !== "string") return <BlockView block={value} />;

    if (kind === "bool") return <span {...dropAttr} className={`blk-bool-slot ${hot}`} />;

    if (kind === "num" || kind === "text") {
        if (ed.palette) {
            return <span className="rounded-full bg-white px-2 text-[#1e3a5f] min-w-[2.2em] text-center">{value || " "}</span>;
        }
        return (
            <span {...dropAttr} className={`inline-flex rounded-full ${hot}`}>
                <input
                    value={value}
                    inputMode={kind === "num" ? "decimal" : "text"}
                    size={Math.max(2, value.length + 1)}
                    onChange={(e) => ed.setArg(block.id, arg, e.target.value)}
                />
            </span>
        );
    }

    // Menus déroulants
    const options = menuOptions(kind, ed);
    const current = value || options[0]?.value || "";
    if (ed.palette) {
        const label = options.find((o) => o.value === current)?.label ?? current;
        return <span className="rounded-full bg-black/15 px-2 py-0.5">{label || "…"} ▾</span>;
    }
    return (
        <select
            value={current}
            onChange={(e) => {
                let v = e.target.value;
                if (v === "__new_var") v = ed.newVariable() ?? current;
                if (v === "__new_msg") v = ed.newMessage() ?? current;
                ed.setArg(block.id, arg, v);
            }}
        >
            {!options.some((o) => o.value === current) && current && <option value={current}>{current}</option>}
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            {kind === "var" && <option value="__new_var">Nouvelle variable…</option>}
            {kind === "msg" && <option value="__new_msg">Nouveau message…</option>}
        </select>
    );
}

function menuOptions(kind: ArgKind, ed: EditorApi): { value: string; label: string }[] {
    switch (kind) {
        case "costume": return ed.sprite.costumes.map((c) => ({ value: c.name, label: c.name }));
        case "sprite": return ed.project.sprites.filter((s) => s.name !== ed.sprite.name).map((s) => ({ value: s.name, label: s.name }));
        case "var": return ed.project.variables.map((v) => ({ value: v.name, label: v.name }));
        case "msg": {
            const msgs = new Set([...messagesOf(ed.project), "main", "ouvre"]);
            return [...msgs].map((m) => ({ value: m, label: m }));
        }
        case "dir": return DIR_OPTIONS;
        case "onoff": return [{ value: "1", label: "allumée" }, { value: "0", label: "éteinte" }];
        case "drag": return [{ value: "glissable", label: "glissable" }, { value: "non glissable", label: "non glissable" }];
        default: return [];
    }
}
