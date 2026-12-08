// ─── Dessin des blocs (palette et zone de code) ─────────────────────────────

import { createContext, useContext } from "react";
import { Flag, RotateCw } from "lucide-react";
import type { Block, Project, SpriteDef } from "./model";
import { messagesOf } from "./model";
import { CAT_COLOR, DEFS, DIR_OPTIONS, parseLabel, type ArgKind, type BlockDef } from "./catalog";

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

export function BlockList({ blocks, ghost }: { blocks: Block[]; ghost?: string }) {
    return (
        <div className="flex flex-col items-start">
            {ghost && <div className="drop-ghost" data-drop={ghost} />}
            {blocks.map((b) => <BlockView key={b.id} block={b} />)}
        </div>
    );
}

export function BlockView({ block }: { block: Block }) {
    const ed = useEditor();
    const def = DEFS[block.op];
    if (!def) return <div className="blk bg-slate-400 px-3 py-1.5">bloc inconnu : {block.op}</div>;
    const color = CAT_COLOR[def.cat];
    const faded = ed.dragging.has(block.id) ? "opacity-40" : "";
    const drop = (key: string) => (ed.palette ? {} : { "data-drop": key });
    const hot = (key: string) => (!ed.palette && ed.hot === key ? "shape-hot" : "");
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
                className={`blk inline-flex items-center gap-1 py-1 ${isBool ? "px-4" : "px-2.5 rounded-full"} ${faded} cursor-grab align-middle`}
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
            <div className={`flex flex-col ${faded}`} onPointerDown={onDown}>
                <div {...drop(`inside:${block.id}:body`)} className={`blk shape-c-top rounded-b-none flex flex-nowrap items-center gap-1.5 px-3 py-1.5 cursor-grab ${hot(`inside:${block.id}:body`)}`} style={{ background: color }}>
                    <Label block={block} def={def} />
                </div>
                <div className="flex">
                    <div className="w-3.5 shrink-0" style={{ background: color }} />
                    <div className="min-h-8 min-w-24"><BlockList blocks={block.body ?? []} ghost={!ed.palette && ed.hot === `inside:${block.id}:body` ? ed.hot : undefined} /></div>
                </div>
                {def.shape === "c2" && (
                    <>
                        <div {...drop(`inside:${block.id}:body2`)} className={`blk shape-c-mid rounded-none px-3 py-1 cursor-grab ${hot(`inside:${block.id}:body2`)}`} style={{ background: color }}>
                            {def.label2}
                        </div>
                        <div className="flex">
                            <div className="w-3.5 shrink-0" style={{ background: color }} />
                            <div className="min-h-8 min-w-24"><BlockList blocks={block.body2 ?? []} ghost={!ed.palette && ed.hot === `inside:${block.id}:body2` ? ed.hot : undefined} /></div>
                        </div>
                    </>
                )}
                <div
                    {...(def.capBottom ? {} : drop(`after:${block.id}`))}
                    className={`blk rounded-t-none h-5 w-32 flex items-center justify-end pr-2 ${def.capBottom ? "shape-c-bottom-cap" : "shape-c-bottom"} ${hot(`after:${block.id}`)}`}
                    style={{ background: color }}
                >
                    {def.capBottom && <RotateCw className="size-3.5" />}
                </div>
                {ghostAfter && <div className="drop-ghost" data-drop={`after:${block.id}`} />}
            </div>
        );
    }

    const isHat = def.shape === "hat";
    const shape = isHat ? "shape-hat" : def.shape === "cap" ? "shape-cap" : "shape-stack";
    return (
        <>
            <div
                onPointerDown={onDown}
                {...(def.shape === "cap" ? {} : drop(`after:${block.id}`))}
                className={`blk ${shape} ${isHat ? "blk-hat pt-3 pb-2 min-w-36" : "py-1.5 min-w-16"} flex flex-nowrap items-center gap-1.5 px-3 cursor-grab ${faded} ${hot(`after:${block.id}`)}`}
                style={{ background: color }}
            >
                <Label block={block} def={def} />
            </div>
            {ghostAfter && <div className="drop-ghost" data-drop={`after:${block.id}`} />}
        </>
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
    const dropAttr = ed.palette ? {} : { "data-drop": slotKey };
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
