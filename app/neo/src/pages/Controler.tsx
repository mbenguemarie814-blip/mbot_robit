// ─── Contrôler : la télécommande que l'élève compose lui-même ───────────────
// Réserve de commandes à gauche, espace de contrôle au milieu, poubelle à
// droite. On glisse (souris ou doigt) ou on touche une tuile pour l'ajouter ;
// on range les cartes en les glissant l'une sur l'autre ; on jette à la
// poubelle ou avec le ×. Chaque commande envoie un vrai ordre au robot.

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
    ArrowDown, ArrowLeft, ArrowLeftRight, ArrowRight, ArrowUp, ArrowUpDown, Bot, Circle, Footprints, Gauge,
    Lightbulb, Move, Music2, Octagon, Route, SlidersHorizontal, SlidersVertical, X,
} from "lucide-react";
import { BackButton, FullscreenButton, LandscapeGate, Neo } from "@/components/ui";
import { FatScrollbar } from "@/components/FatScrollbar";
import { useRobot } from "@/hooks/use-robot";
import { go } from "@/lib/router";
import { uid } from "@/coder/model";

type CmdType =
    | "joystick" | "croix" | "vslider" | "hslider" | "updown" | "leftright" | "vitesse"
    | "stop" | "led" | "danser" | "mode" | "auto" | "parcours";

interface CmdDef { type: CmdType; name: string; icon: typeof Circle; grad: string; dot: string }

const COMMANDS: CmdDef[] = [
    { type: "joystick", name: "Joystick", icon: Circle, grad: "from-indigo-500 to-violet-600", dot: "bg-indigo-500" },
    { type: "croix", name: "Croix", icon: Move, grad: "from-green-500 to-emerald-700", dot: "bg-green-600" },
    { type: "vslider", name: "Curseur vertical", icon: SlidersVertical, grad: "from-violet-500 to-fuchsia-600", dot: "bg-fuchsia-600" },
    { type: "hslider", name: "Curseur horizontal", icon: SlidersHorizontal, grad: "from-teal-500 to-cyan-700", dot: "bg-teal-600" },
    { type: "updown", name: "Boutons ↑↓", icon: ArrowUpDown, grad: "from-blue-500 to-indigo-600", dot: "bg-blue-600" },
    { type: "leftright", name: "Boutons ←→", icon: ArrowLeftRight, grad: "from-teal-500 to-green-700", dot: "bg-teal-700" },
    { type: "vitesse", name: "Vitesse", icon: Gauge, grad: "from-green-500 to-blue-600", dot: "bg-emerald-600" },
    { type: "stop", name: "Bouton STOP", icon: Octagon, grad: "from-red-500 to-rose-600", dot: "bg-red-500" },
    { type: "led", name: "LED", icon: Lightbulb, grad: "from-amber-400 to-yellow-500", dot: "bg-amber-400" },
    { type: "danser", name: "Danser", icon: Music2, grad: "from-violet-500 to-pink-500", dot: "bg-pink-500" },
    { type: "mode", name: "Marcher / Rouler", icon: Footprints, grad: "from-orange-500 to-amber-500", dot: "bg-orange-500" },
    { type: "auto", name: "Pilote auto", icon: Bot, grad: "from-slate-500 to-green-600", dot: "bg-green-600" },
    { type: "parcours", name: "Parcours", icon: Route, grad: "from-pink-500 to-rose-600", dot: "bg-rose-500" },
];
const DEF = Object.fromEntries(COMMANDS.map((c) => [c.type, c])) as Record<CmdType, CmdDef>;

interface Placed { key: string; type: CmdType }
const STORE = "neo:manette";
const DEFAULT: CmdType[] = ["joystick", "vitesse", "vslider", "hslider", "updown", "leftright"];

function loadLayout(): Placed[] {
    try {
        const raw = localStorage.getItem(STORE);
        if (raw) {
            const list = JSON.parse(raw) as Placed[];
            if (Array.isArray(list)) return list.filter((p) => DEF[p.type]);
        }
    } catch { /* défaut */ }
    return DEFAULT.map((type) => ({ key: uid(), type }));
}

type Drag = { kind: "new"; type: CmdType } | { kind: "move"; key: string };

export function Controler() {
    const r = useRobot();
    const [layout, setLayout] = useState<Placed[]>(loadLayout);
    const [bubble, setBubble] = useState("Prêt !");
    const [drag, setDrag] = useState<{ d: Drag; x: number; y: number; started: boolean } | null>(null);
    const [hot, setHot] = useState<string | null>(null);
    const bubbleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const reserveRef = useRef<HTMLElement>(null);
    const spaceRef = useRef<HTMLElement>(null);

    useEffect(() => { localStorage.setItem(STORE, JSON.stringify(layout)); }, [layout]);

    // Sécurité : en quittant la page, le robot s'arrête
    useEffect(() => () => { if (r.isConnected) r.send({ cmd: "DIR", dir: "S" }); }, [r.isConnected]); // eslint-disable-line react-hooks/exhaustive-deps

    const say = (text: string) => {
        setBubble(text);
        if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
        bubbleTimer.current = setTimeout(() => setBubble("Prêt !"), 3500);
    };

    const add = (type: CmdType, at?: number) => {
        setLayout((l) => {
            const n = [...l];
            n.splice(at ?? n.length, 0, { key: uid(), type });
            return n;
        });
        say(`${DEF[type].name} ajouté !`);
    };
    const remove = (key: string) => {
        setLayout((l) => l.filter((p) => p.key !== key));
        say("Commande supprimée !");
    };
    const moveTo = (key: string, targetKey: string | null) => {
        setLayout((l) => {
            const from = l.findIndex((p) => p.key === key);
            if (from < 0) return l;
            const n = [...l];
            const [item] = n.splice(from, 1);
            const to = targetKey ? l.findIndex((p) => p.key === targetKey) : n.length;
            n.splice(to < 0 ? n.length : to, 0, item);
            return n;
        });
        say("C'est déplacé !");
    };

    // ── Glisser-déposer (souris et doigt) ──────────────────────────────────────
    const begin = (e: React.PointerEvent, d: Drag) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        e.preventDefault();
        const sx = e.clientX, sy = e.clientY;
        let state = { d, x: sx, y: sy, started: false };
        let target: string | null = null;
        const pick = (x: number, y: number) => {
            for (const el of document.elementsFromPoint(x, y)) {
                const k = (el as HTMLElement).dataset?.ctl;
                if (!k) continue;
                if (d.kind === "move" && k === `card:${d.key}`) continue;
                if (d.kind === "new" && k === "trash") return null;
                return k;
            }
            return null;
        };
        const move = (ev: PointerEvent) => {
            state = { ...state, x: ev.clientX, y: ev.clientY };
            if (!state.started && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) state.started = true;
            if (state.started) {
                ev.preventDefault();
                target = pick(ev.clientX, ev.clientY);
                setHot(target);
                setDrag(state);
            }
        };
        const up = () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
            window.removeEventListener("pointercancel", up);
            setDrag(null);
            setHot(null);
            if (!state.started) {
                if (d.kind === "new") add(d.type);
                return;
            }
            if (!target) return;
            if (d.kind === "new") {
                if (target === "space") add(d.type);
                else if (target.startsWith("card:")) {
                    const k = target.slice(5);
                    setLayout((l) => { const i = l.findIndex((p) => p.key === k); const n = [...l]; n.splice(i < 0 ? n.length : i, 0, { key: uid(), type: d.type }); return n; });
                    say(`${DEF[d.type].name} ajouté !`);
                }
            } else {
                if (target === "trash") remove(d.key);
                else if (target.startsWith("card:")) moveTo(d.key, target.slice(5));
                else if (target === "space") moveTo(d.key, null);
            }
        };
        window.addEventListener("pointermove", move, { passive: false });
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", up);
    };

    const dragging = drag?.started ?? false;
    const overTrash = hot === "trash";

    return (
        // touch-action « pan » : on peut faire défiler, mais pas zoomer à deux doigts
        // ni zoomer par double-toucher pendant qu'on pilote.
        <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto overscroll-none p-3 [touch-action:pan-x_pan-y] wide:overflow-hidden short:gap-1.5 short:p-1.5 short:pl-[max(0.375rem,env(safe-area-inset-left))] short:pr-[max(0.375rem,env(safe-area-inset-right))]">
            <header className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-3">
                <BackButton />
                <h1 className="text-xl font-black sm:text-3xl short:text-lg">Contrôler</h1>
                <button
                    onClick={() => !r.isConnected && go({ page: "connecter" })}
                    className={`flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-black shadow-sm sm:text-sm ${r.isConnected ? "bg-white text-emerald-800" : "bg-white text-red-700"}`}
                >
                    <span className={`size-2.5 shrink-0 rounded-full ${r.isConnected ? "bg-emerald-500" : "bg-red-500"}`} />
                    {r.isConnected ? "Connecté" : "Non connecté"}
                </button>
                <div className="flex min-w-0 items-center gap-2 max-sm:order-last max-sm:w-full max-sm:justify-end sm:ml-auto">
                    <span className="min-w-0 truncate rounded-2xl bg-white px-3 py-1.5 text-xs font-black text-emerald-800 shadow-sm sm:text-sm short:py-1">{bubble}</span>
                    <Neo className="size-10 shrink-0 sm:size-12 short:size-8" />
                </div>
                <div className="ml-auto sm:ml-0"><FullscreenButton /></div>
            </header>
            <LandscapeGate />

            <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] content-start gap-3 wide:content-stretch wide:grid-cols-[112px_minmax(0,1fr)_96px] lg:grid-cols-[180px_minmax(0,1fr)_150px] short:gap-1.5 short:grid-cols-[128px_minmax(0,1fr)_64px]">
                {/* Réserve de commandes */}
                <div className="relative min-w-0 wide:min-h-0">
                <aside ref={reserveRef} className="no-vbar h-full rounded-3xl bg-white p-3 shadow-sm wide:overflow-y-auto wide:pr-6 short:rounded-2xl short:p-1.5 short:pr-5">
                    <h2 className="mb-2 font-black short:hidden">Les commandes</h2>
                    <div className="flex gap-2 overflow-x-auto pb-1 wide:grid wide:grid-cols-1 wide:overflow-visible lg:grid-cols-2 short:grid-cols-2 short:gap-x-1 short:gap-y-1.5 short:pb-0">
                        {COMMANDS.map((c) => {
                            const Icon = c.icon;
                            return (
                                <button
                                    key={c.type}
                                    onPointerDown={(e) => begin(e, { kind: "new", type: c.type })}
                                    className="press flex w-[68px] shrink-0 touch-none flex-col items-center gap-1 wide:w-auto short:gap-0.5"
                                >
                                    <span className={`grid size-14 place-items-center rounded-2xl bg-gradient-to-br text-white shadow ${c.grad} short:size-11 short:rounded-xl`}><Icon className="size-6 short:size-5" strokeWidth={2.5} /></span>
                                    <span className="text-center text-[11px] font-extrabold leading-tight short:line-clamp-1 short:text-[9px]">{c.name}</span>
                                </button>
                            );
                        })}
                    </div>
                </aside>
                <FatScrollbar target={reserveRef} width={14} />
                </div>

                {/* Espace de contrôle */}
                <div data-ctl="space" className="relative min-w-0 wide:min-h-0">
                <section
                    ref={spaceRef}
                    data-ctl="space"
                    className={`no-vbar h-full rounded-3xl border-2 bg-white/70 p-3 wide:overflow-y-auto wide:pr-7 short:rounded-2xl short:p-1.5 short:pr-6 ${dragging && drag?.d.kind === "new" ? "border-dashed border-green-500" : "border-white"}`}
                    style={{ backgroundImage: "radial-gradient(#d7dee8 1px, transparent 1px)", backgroundSize: "18px 18px" }}
                >
                    <div data-ctl="space" className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3 short:grid-cols-[repeat(auto-fill,minmax(130px,1fr))] short:gap-1.5">
                        {layout.map((p) => (
                            <CardShell
                                key={p.key}
                                placed={p}
                                hot={hot === `card:${p.key}`}
                                faded={dragging && drag?.d.kind === "move" && drag.d.key === p.key}
                                onGrab={(e) => begin(e, { kind: "move", key: p.key })}
                                onRemove={() => remove(p.key)}
                            >
                                <Command type={p.type} say={say} />
                            </CardShell>
                        ))}
                        <div data-ctl="space" className="grid min-h-28 place-items-center rounded-2xl border-2 border-dashed border-slate-300 p-3 text-center text-sm font-bold text-slate-400 short:min-h-20 short:p-1.5 short:text-xs">
                            Glisse une commande ici
                        </div>
                    </div>
                </section>
                <FatScrollbar target={spaceRef} />
                </div>

                {/* Poubelle */}
                <div
                    data-ctl="trash"
                    className={`flex items-center justify-center gap-3 rounded-3xl border-2 border-dashed p-3 text-center transition-all wide:flex-col short:gap-1 short:rounded-2xl short:p-1 ${overTrash ? "scale-105 border-red-500 bg-red-100" : "border-rose-300 bg-rose-50"}`}
                >
                    <img data-ctl="trash" src={overTrash ? "/assets/costumes/poubelle-ouverte.svg" : "/assets/costumes/poubelle-fermee.svg"} alt="" className="h-12 w-11 object-contain short:h-9 short:w-8" />
                    <span data-ctl="trash" className="text-sm font-black text-red-700 short:text-[10px] short:leading-tight">Glisse ici pour supprimer</span>
                </div>
            </div>

            {/* Ce qui suit le doigt */}
            {dragging && drag && (
                <div className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2" style={{ left: drag.x, top: drag.y }}>
                    {(() => {
                        const type = drag.d.kind === "new" ? drag.d.type : layout.find((p) => p.key === (drag.d as { key: string }).key)?.type;
                        if (!type) return null;
                        const c = DEF[type];
                        const Icon = c.icon;
                        return (
                            <span className={`flex items-center gap-2 rounded-2xl bg-gradient-to-br px-3 py-2 font-black text-white shadow-xl ${c.grad}`}>
                                <Icon className="size-5" /> {c.name}
                            </span>
                        );
                    })()}
                </div>
            )}
        </div>
    );
}

function CardShell({ placed, hot, faded, onGrab, onRemove, children }: {
    placed: Placed; hot: boolean; faded: boolean; onGrab: (e: React.PointerEvent) => void; onRemove: () => void; children: ReactNode;
}) {
    const c = DEF[placed.type];
    return (
        <div
            data-ctl={`card:${placed.key}`}
            className={`flex min-h-28 min-w-0 flex-col rounded-2xl bg-white short:min-h-0 shadow-[0_6px_20px_-10px_rgb(30_58_95/0.35)] transition ${hot ? "ring-4 ring-green-400" : ""} ${faded ? "opacity-40" : ""}`}
        >
            <div onPointerDown={onGrab} className="flex cursor-grab touch-none items-center gap-2 py-0.5 pl-3 pr-1 short:pl-2" title="Glisse pour déplacer">
                <span className={`size-2.5 shrink-0 rounded-full ${c.dot}`} />
                <span className="truncate text-sm font-black short:text-xs">{c.name}</span>
                <button
                    aria-label={`Retirer ${c.name}`}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={onRemove}
                    className="ml-auto grid size-11 shrink-0 place-items-center rounded-full short:size-8"
                >
                    <span className="grid size-7 place-items-center rounded-full bg-slate-100 text-slate-600"><X className="size-4" /></span>
                </button>
            </div>
            <div className="grid flex-1 place-items-center px-2 pb-2 short:px-1.5 short:pb-1.5">{children}</div>
        </div>
    );
}

// ─── Les commandes ──────────────────────────────────────────────────────────

function Command({ type, say }: { type: CmdType; say: (t: string) => void }) {
    const r = useRobot();
    const hold = (dir: "F" | "B" | "L" | "R") => ({
        onPointerDown: (e: React.PointerEvent) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); r.send({ cmd: "DIR", dir }); },
        onPointerUp: () => r.send({ cmd: "DIR", dir: "S" }),
        onPointerCancel: () => r.send({ cmd: "DIR", dir: "S" }),
        onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    });
    const btn = "press grid size-12 touch-none select-none short:size-11 place-items-center rounded-xl text-white shadow-[0_4px_0_rgb(0_0_0/0.18)]";

    switch (type) {
        case "joystick": return <Joystick onStart={() => say("Je bouge dans tous les sens")} />;
        case "croix":
            return (
                <div className="grid grid-cols-3 gap-1.5 short:gap-0.5" onPointerDown={() => say("Je vais dans cette direction")}>
                    <span /><button aria-label="Avancer" className={`${btn} bg-green-600`} {...hold("F")}><ArrowUp className="size-6" /></button><span />
                    <button aria-label="Gauche" className={`${btn} bg-green-600`} {...hold("L")}><ArrowLeft className="size-6" /></button>
                    <span />
                    <button aria-label="Droite" className={`${btn} bg-green-600`} {...hold("R")}><ArrowRight className="size-6" /></button>
                    <span /><button aria-label="Reculer" className={`${btn} bg-green-600`} {...hold("B")}><ArrowDown className="size-6" /></button><span />
                </div>
            );
        case "vslider": return <PillSlider vertical onDone={(v) => say(`Curseur vertical : ${v} %`)} />;
        case "hslider": return <PillSlider onDone={(v) => say(`Curseur horizontal : ${v} %`)} />;
        case "updown":
            return (
                <div className="flex flex-col gap-2 short:flex-row" onPointerDown={() => say("J'avance ou je recule")}>
                    <button aria-label="Avancer" className={`${btn} bg-blue-600`} {...hold("F")}><ArrowUp className="size-6" /></button>
                    <button aria-label="Reculer" className={`${btn} bg-teal-700`} {...hold("B")}><ArrowDown className="size-6" /></button>
                </div>
            );
        case "leftright":
            return (
                <div className="flex gap-2" onPointerDown={() => say("Je tourne")}>
                    <button aria-label="Gauche" className={`${btn} bg-blue-600`} {...hold("L")}><ArrowLeft className="size-6" /></button>
                    <button aria-label="Droite" className={`${btn} bg-teal-700`} {...hold("R")}><ArrowRight className="size-6" /></button>
                </div>
            );
        case "vitesse": return <Vitesse say={say} />;
        case "stop":
            return (
                <button
                    aria-label="Stop"
                    onClick={() => { r.send({ cmd: "STOP" }); say("Je m'arrête !"); }}
                    className="press grid size-20 place-items-center rounded-full bg-red-500 short:size-16 text-lg font-black text-white shadow-[0_5px_0_#b91c1c]"
                >
                    STOP
                </button>
            );
        case "led": return <Led say={say} />;
        case "danser":
            return (
                <button onClick={() => { r.send({ cmd: "DANCE" }); say("Je danse !"); }} className="press flex items-center gap-2 rounded-2xl bg-gradient-to-br from-violet-500 to-pink-500 px-5 py-3 font-black text-white shadow">
                    <Music2 className="size-5" /> Danser
                </button>
            );
        case "mode": return <Mode say={say} />;
        case "auto": return <Auto say={say} />;
        case "parcours": return <Parcours say={say} />;
    }
}

function Joystick({ onStart }: { onStart: () => void }) {
    const r = useRobot();
    const ref = useRef<HTMLDivElement>(null);
    const [p, setP] = useState({ x: 0, y: 0 });
    const last = useRef({ x: 127, y: 127 });
    const move = (e: React.PointerEvent) => {
        const el = ref.current;
        if (!el || !el.hasPointerCapture(e.pointerId)) return;
        const b = el.getBoundingClientRect();
        const max = b.width / 2 - 18;
        let dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
        const d = Math.hypot(dx, dy);
        if (d > max) { dx = (dx / d) * max; dy = (dy / d) * max; }
        setP({ x: dx, y: dy });
        const nx = Math.round((dx / max + 1) * 127.5), ny = Math.round((dy / max + 1) * 127.5);
        if (Math.abs(nx - last.current.x) > 3 || Math.abs(ny - last.current.y) > 3) {
            last.current = { x: nx, y: ny };
            r.send({ cmd: "JOY", x: nx, y: ny });
        }
    };
    const end = () => { setP({ x: 0, y: 0 }); last.current = { x: 127, y: 127 }; r.send({ cmd: "JOY", x: 127, y: 127 }); };
    return (
        <div
            ref={ref}
            onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); onStart(); move(e); }}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            className="relative grid size-32 touch-none select-none place-items-center rounded-full bg-indigo-100 short:size-20"
        >
            <div className="size-[70%] rounded-full bg-indigo-200/70" />
            <div className="absolute size-12 rounded-full short:size-10 bg-gradient-to-br from-blue-500 to-violet-600 shadow-lg" style={{ transform: `translate(${p.x}px, ${p.y}px)` }} />
        </div>
    );
}

function PillSlider({ vertical = false, onDone }: { vertical?: boolean; onDone: (v: number) => void }) {
    const ref = useRef<HTMLDivElement>(null);
    const [v, setV] = useState(50);
    const set = (e: React.PointerEvent) => {
        const el = ref.current;
        if (!el || !el.hasPointerCapture(e.pointerId)) return;
        const b = el.getBoundingClientRect();
        const k = vertical ? 1 - (e.clientY - b.top - 18) / (b.height - 36) : (e.clientX - b.left - 18) / (b.width - 36);
        setV(Math.round(Math.max(0, Math.min(1, k)) * 100));
    };
    return (
        <div className="flex flex-col items-center gap-1 short:flex-row short:gap-1.5">
            <div
                ref={ref}
                onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); set(e); }}
                onPointerMove={set}
                onPointerUp={() => onDone(v)}
                onPointerCancel={() => onDone(v)}
                className={`relative touch-none rounded-full border-4 border-violet-600 bg-violet-300 ${vertical ? "h-28 w-12 short:h-[76px]" : "h-12 w-36 short:w-28"}`}
            >
                <div
                    className="absolute size-9 rounded-full bg-white shadow"
                    style={vertical ? { left: 2, top: `calc((100% - 40px) * ${(100 - v) / 100} + 2px)` } : { top: 2, left: `calc((100% - 40px) * ${v / 100} + 2px)` }}
                />
            </div>
            <span className="whitespace-nowrap text-xs font-black text-violet-700">{v} %</span>
        </div>
    );
}

function Vitesse({ say }: { say: (t: string) => void }) {
    const r = useRobot();
    const [v, setV] = useState(60);
    return (
        <div className="w-full">
            <div className="flex justify-between text-sm font-black"><span>Vitesse</span><span className="text-green-600">{v} %</span></div>
            <input
                type="range" min={0} max={100} step={5} value={v}
                onChange={(e) => setV(Number(e.target.value))}
                onPointerUp={() => { r.send({ cmd: "SPD", value: v }); say(`Vitesse : ${v} %`); }}
                onKeyUp={() => { r.send({ cmd: "SPD", value: v }); say(`Vitesse : ${v} %`); }}
                className="range-big w-full cursor-pointer"
            />
        </div>
    );
}

function Led({ say }: { say: (t: string) => void }) {
    const r = useRobot();
    const [on, setOn] = useState(false);
    return (
        <button
            aria-label={on ? "Éteindre la LED" : "Allumer la LED"}
            onClick={() => { r.send({ cmd: "LED", on: !on, color: "#ffd000" }); setOn(!on); say(on ? "Lumière éteinte" : "Lumière allumée !"); }}
            className={`press grid size-20 place-items-center rounded-full border-4 transition short:size-16 ${on ? "border-yellow-400 bg-yellow-300 shadow-[0_0_30px_8px_rgb(250_204_21/0.6)]" : "border-slate-200 bg-slate-100"}`}
        >
            <Lightbulb className={`size-9 ${on ? "fill-yellow-100 text-amber-700" : "text-slate-500"}`} />
        </button>
    );
}

function Mode({ say }: { say: (t: string) => void }) {
    const r = useRobot();
    const [mode, setMode] = useState<"walk" | "roll">("roll");
    const pick = (m: "walk" | "roll") => { setMode(m); r.send({ cmd: "MODE", mode: m }); say(m === "walk" ? "Je marche" : "Je roule"); };
    return (
        <div className="flex gap-2">
            {(["walk", "roll"] as const).map((m) => (
                <button key={m} onClick={() => pick(m)} className={`press rounded-xl px-3 py-2.5 font-black ${mode === m ? "bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow" : "bg-slate-100 text-slate-500"}`}>
                    {m === "walk" ? "Marcher" : "Rouler"}
                </button>
            ))}
        </div>
    );
}

function Auto({ say }: { say: (t: string) => void }) {
    const r = useRobot();
    const on = r.auto !== null;
    const toggle = () => {
        if (on) { r.stopAuto(); say("Pilote auto arrêté"); return; }
        if (!r.isConnected) { say("Connecte-moi d'abord !"); return; }
        if (!r.canAuto) { say("Il me faut un capteur de distance pour ça."); return; }
        r.startAuto();
        say("Pilote auto en marche !");
    };
    return (
        <button role="switch" aria-checked={on} onClick={toggle} className={`relative h-12 w-24 rounded-full transition ${on ? "bg-green-500" : "bg-slate-300"}`}>
            <span className={`absolute top-1.5 size-9 rounded-full bg-white shadow transition-all ${on ? "left-[52px]" : "left-1.5"}`} />
        </button>
    );
}

// Le parcours : tout droit, à droite, tout droit, à gauche, tout droit
const ETAPES: { dir: "F" | "L" | "R"; ms: number }[] = [
    { dir: "F", ms: 1200 }, { dir: "R", ms: 500 }, { dir: "F", ms: 1000 }, { dir: "L", ms: 500 }, { dir: "F", ms: 1000 },
];
const PATH = "M10 50 C 40 50, 40 15, 70 15 S 100 50, 130 50";

function Parcours({ say }: { say: (t: string) => void }) {
    const r = useRobot();
    const [t, setT] = useState<number | null>(null);
    const stopRef = useRef(false);
    const pathRef = useRef<SVGPathElement>(null);
    useEffect(() => () => { stopRef.current = true; }, []);

    const follow = async () => {
        if (t !== null) return;
        say("Je suis le chemin");
        stopRef.current = false;
        const total = ETAPES.reduce((s, e) => s + e.ms, 0);
        let done = 0;
        for (const e of ETAPES) {
            if (stopRef.current) break;
            r.send({ cmd: "DIR", dir: e.dir });
            const start = Date.now();
            while (Date.now() - start < e.ms && !stopRef.current) {
                setT((done + Date.now() - start) / total);
                await new Promise((res) => setTimeout(res, 40));
            }
            done += e.ms;
        }
        r.send({ cmd: "DIR", dir: "S" });
        setT(null);
    };

    let dot = { x: 10, y: 50 };
    if (t !== null && pathRef.current) {
        const len = pathRef.current.getTotalLength();
        const pt = pathRef.current.getPointAtLength(len * t);
        dot = { x: pt.x, y: pt.y };
    }
    return (
        <div className="flex w-full flex-col items-center gap-2">
            <svg viewBox="0 0 140 64" className="w-full max-w-44 short:max-w-28">
                <path ref={pathRef} d={PATH} fill="none" stroke="#cbd5e1" strokeWidth="6" strokeLinecap="round" strokeDasharray="2 9" />
                <circle cx="10" cy="50" r="7" fill="#22c55e" />
                <circle cx="130" cy="50" r="7" fill="#ec4899" />
                {t !== null && <circle cx={dot.x} cy={dot.y} r="6" fill="#4f46e5" />}
            </svg>
            <button onClick={follow} disabled={t !== null} className="press rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 px-4 py-2 font-black text-white shadow disabled:opacity-60">
                {t !== null ? "En route…" : "Suivre"}
            </button>
        </div>
    );
}
