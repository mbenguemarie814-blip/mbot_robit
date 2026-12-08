// ─── Barre de défilement épaisse, facile à attraper au doigt ────────────────
// Les barres du navigateur sont fines (et parfois invisibles sur téléphone) :
// on dessine la nôtre à droite de la zone. On peut glisser la poignée, ou
// toucher la barre pour descendre / monter d'une page.
// À placer dans un parent `relative`, à côté de l'élément qui défile.

import { useEffect, useRef, useState } from "react";

export function FatScrollbar({ target, width = 16, className = "" }: {
    target: React.RefObject<HTMLElement | null>;
    width?: number;
    className?: string;
}) {
    const track = useRef<HTMLDivElement>(null);
    const [m, setM] = useState({ show: false, top: 0, size: 0 });

    useEffect(() => {
        const el = target.current;
        if (!el) return;
        const update = () => {
            const t = track.current;
            const max = el.scrollHeight - el.clientHeight;
            const H = t?.clientHeight ?? el.clientHeight;
            const size = Math.max(48, (H * el.clientHeight) / Math.max(1, el.scrollHeight));
            const top = max > 0 ? (el.scrollTop / max) * (H - size) : 0;
            setM((p) => (p.show === max > 2 && Math.abs(p.top - top) < 0.5 && Math.abs(p.size - size) < 0.5 ? p : { show: max > 2, top, size }));
        };
        update();
        el.addEventListener("scroll", update, { passive: true });
        const ro = new ResizeObserver(update);
        const observeAll = () => { ro.disconnect(); ro.observe(el); for (const c of el.children) ro.observe(c); };
        observeAll();
        const mo = new MutationObserver(() => { observeAll(); update(); });
        mo.observe(el, { childList: true, subtree: true });
        return () => { el.removeEventListener("scroll", update); ro.disconnect(); mo.disconnect(); };
    }, [target]);

    const onThumb = (e: React.PointerEvent) => {
        const el = target.current, t = track.current;
        if (!el || !t) return;
        e.preventDefault();
        e.stopPropagation();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        const y0 = e.clientY, s0 = el.scrollTop;
        const k = (el.scrollHeight - el.clientHeight) / Math.max(1, t.clientHeight - m.size);
        const move = (ev: PointerEvent) => { el.scrollTop = s0 + (ev.clientY - y0) * k; };
        const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", up);
    };

    const onTrack = (e: React.PointerEvent) => {
        const el = target.current, t = track.current;
        if (!el || !t) return;
        e.preventDefault();
        const y = e.clientY - t.getBoundingClientRect().top;
        el.scrollBy({ top: (y < m.top ? -1 : 1) * el.clientHeight * 0.85, behavior: "smooth" });
    };

    return (
        <div
            ref={track}
            onPointerDown={onTrack}
            aria-hidden
            className={`absolute bottom-2 right-1 top-2 z-10 touch-none rounded-full bg-slate-200/90 ${m.show ? "" : "invisible"} ${className}`}
            style={{ width }}
        >
            <div
                onPointerDown={onThumb}
                className="absolute inset-x-0 cursor-grab rounded-full bg-slate-500 shadow-[inset_0_0_0_2px_rgb(255_255_255/0.35)] active:cursor-grabbing active:bg-slate-600"
                style={{ top: m.top, height: m.size }}
            />
        </div>
    );
}
