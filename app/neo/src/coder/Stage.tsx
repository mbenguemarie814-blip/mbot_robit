// ─── La scène : 480 × 360, comme Scratch ────────────────────────────────────

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Project } from "./model";
import type { Runtime } from "./runtime";

const W = 480;
const H = 360;

export function Stage({ runtime, project, className = "" }: { runtime: Runtime; project: Project; className?: string }) {
    useSyncExternalStore(runtime.subscribe, runtime.getVersion);
    const outer = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(1);
    const drag = useRef<{ name: string; dx: number; dy: number; moved: boolean; sx: number; sy: number; pointer: number } | null>(null);

    useEffect(() => {
        const el = outer.current;
        if (!el) return;
        const ro = new ResizeObserver(() => setScale(el.clientWidth / W));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const toStage = (e: React.PointerEvent) => {
        const r = outer.current!.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * W - W / 2;
        const y = H / 2 - ((e.clientY - r.top) / r.height) * H;
        return { x: Math.max(-W / 2, Math.min(W / 2, x)), y: Math.max(-H / 2, Math.min(H / 2, y)) };
    };

    const onDown = (e: React.PointerEvent) => {
        const p = toStage(e);
        runtime.mouse = { ...p, down: true };
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        const hit = [...runtime.sprites].reverse().find((s) => runtime.contains(s, p.x, p.y));
        if (hit) drag.current = { name: hit.name, dx: hit.x - p.x, dy: hit.y - p.y, moved: false, sx: p.x, sy: p.y, pointer: e.pointerId };
        if (runtime.hint) runtime.hint = null;
        runtime.changed();
    };

    const onMove = (e: React.PointerEvent) => {
        const p = toStage(e);
        runtime.mouse = { ...p, down: runtime.mouse.down };
        const d = drag.current;
        if (d && d.pointer === e.pointerId) {
            if (Math.hypot(p.x - d.sx, p.y - d.sy) > 4) d.moved = true;
            const s = runtime.sprites.find((x) => x.name === d.name);
            if (s && s.draggable && d.moved) { s.x = p.x + d.dx; s.y = p.y + d.dy; }
        }
        runtime.changed();
    };

    const onUp = (e: React.PointerEvent) => {
        const d = drag.current;
        drag.current = null;
        runtime.mouse = { ...toStage(e), down: false };
        if (d && !d.moved) runtime.clickSprite(d.name);
        runtime.changed();
    };

    const monitors = project.variables.filter((v) => !runtime.hiddenVars.has(v.name));

    return (
        <div ref={outer} className={`relative w-full overflow-hidden rounded-2xl bg-sky-100 select-none ${className}`} style={{ aspectRatio: "4 / 3" }}>
            <div
                className="absolute left-0 top-0 origin-top-left touch-none"
                style={{ width: W, height: H, transform: `scale(${scale})` }}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                onPointerLeave={(e) => { if (!drag.current) runtime.mouse = { ...toStage(e), down: false }; }}
            >
                <img src={project.backdrop} alt="" draggable={false} className="absolute inset-0 h-full w-full pointer-events-none" />
                {runtime.sprites.map((s) => {
                    if (!s.visible) return null;
                    const c = s.def.costumes[s.costume];
                    const b = runtime.box(s);
                    const w = b.right - b.left, h = b.top - b.bottom;
                    return (
                        <div
                            key={s.name}
                            className="absolute pointer-events-none"
                            style={{
                                left: W / 2 + b.left, top: H / 2 - b.top, width: w, height: h,
                                transform: s.direction !== 90 ? `rotate(${s.direction - 90}deg)` : undefined,
                                transformOrigin: `${((c.cx ?? c.w / 2) / c.w) * 100}% ${((c.cy ?? c.h / 2) / c.h) * 100}%`,
                            }}
                        >
                            {c.src ? (
                                <img src={c.src} alt={s.name} draggable={false} className="h-full w-full" />
                            ) : (
                                <span className="grid h-full w-full place-items-center leading-none" style={{ fontSize: h * 0.8 }}>{c.emoji}</span>
                            )}
                        </div>
                    );
                })}
                {runtime.sprites.map((s) => {
                    if (!s.visible || !s.say) return null;
                    const b = runtime.box(s);
                    const cx = W / 2 + (b.left + b.right) / 2;
                    const top = Math.max(40, H / 2 - b.top + 4);
                    const right = cx > W / 2;
                    return (
                        <div
                            key={`say-${s.name}`}
                            className={`bubble text-[14px] ${right ? "bubble-right" : ""}`}
                            style={right ? { right: Math.max(4, W - cx - 24), top } : { left: Math.max(4, cx - 24), top }}
                        >
                            {s.say}
                        </div>
                    );
                })}
                <div className="absolute left-2 top-2 flex flex-col gap-1" onPointerDown={(e) => e.stopPropagation()}>
                    {monitors.map((v) => {
                        const val = runtime.vars.get(v.name) ?? v.value;
                        return (
                            <div key={v.name} className="rounded-lg border border-slate-300 bg-white/95 px-2 py-0.5 text-[13px] font-bold text-slate-700 shadow-sm">
                                <span>{v.name}</span>{" "}
                                <span className="rounded-md bg-[var(--color-blk-variables)] px-1.5 text-white">{String(val)}</span>
                                {v.slider && (
                                    <input
                                        type="range"
                                        className="block w-32 accent-orange-500"
                                        min={v.slider.min}
                                        max={v.slider.max}
                                        value={Number(val) || 0}
                                        onChange={(e) => runtime.setVar(v.name, Number(e.target.value))}
                                    />
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
            {runtime.hint && (
                <div className="absolute inset-x-2 bottom-2 rounded-xl bg-amber-100/95 px-3 py-2 text-center text-sm font-bold text-amber-900 shadow">
                    {runtime.hint}
                </div>
            )}
        </div>
    );
}
