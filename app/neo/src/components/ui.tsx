import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, Maximize, Minimize } from "lucide-react";
import { back } from "@/lib/router";

export const NEO_IMG = "/assets/neo.png";

export function Neo({ className = "", alt = "Néo" }: { className?: string; alt?: string }) {
    return <img src={NEO_IMG} alt={alt} draggable={false} className={`object-contain select-none ${className}`} />;
}

export function BackButton() {
    return (
        <button onClick={back} aria-label="Retour" className="press grid size-11 shrink-0 place-items-center rounded-full bg-white text-ink shadow-sm">
            <ChevronLeft className="size-6" strokeWidth={2.5} />
        </button>
    );
}

/**
 * Plein écran (sans la barre d'adresse) ; à l'horizontale si le téléphone le permet.
 * Caché quand le navigateur ne sait pas faire (iPhone) ou quand l'app est déjà
 * ouverte depuis l'écran d'accueil.
 */
export function FullscreenButton() {
    const [full, setFull] = useState(() => !!document.fullscreenElement);
    useEffect(() => {
        const on = () => setFull(!!document.fullscreenElement);
        document.addEventListener("fullscreenchange", on);
        return () => document.removeEventListener("fullscreenchange", on);
    }, []);
    const installed = window.matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches;
    if (!document.fullscreenEnabled || installed) return null;
    const toggle = async () => {
        try {
            if (document.fullscreenElement) { await document.exitFullscreen(); return; }
            await document.documentElement.requestFullscreen({ navigationUI: "hide" });
            // Garder la manette à l'horizontale (Chrome Android, en plein écran seulement)
            const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
            await o.lock?.("landscape").catch(() => {});
        } catch { /* refusé par le navigateur : on reste comme avant */ }
    };
    return (
        <button onClick={toggle} aria-label={full ? "Quitter le plein écran" : "Plein écran"} title={full ? "Quitter le plein écran" : "Plein écran"}
            className="press grid size-11 shrink-0 place-items-center rounded-full bg-white text-ink shadow-sm">
            {full ? <Minimize className="size-5" strokeWidth={2.5} /> : <Maximize className="size-5" strokeWidth={2.5} />}
        </button>
    );
}

/** Page simple : bouton retour, titre, contenu centré. */
export function Page({ title, right, children, wide = false }: { title: string; right?: ReactNode; children: ReactNode; wide?: boolean }) {
    return (
        <div className={`mx-auto flex w-full flex-col gap-4 px-4 pb-10 pt-4 ${wide ? "max-w-6xl" : "max-w-xl"}`}>
            <header className="flex items-center gap-3">
                <BackButton />
                <h1 className="text-2xl font-black sm:text-3xl">{title}</h1>
                <div className="ml-auto">{right}</div>
            </header>
            {children}
        </div>
    );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
    return <div className={`rounded-3xl bg-white p-5 shadow-[0_8px_30px_-12px_rgb(30_58_95/0.25)] ${className}`}>{children}</div>;
}

export function BigButton({ children, onClick, color = "bg-tile-yellow text-amber-950", disabled, className = "" }: {
    children: ReactNode; onClick?: () => void; color?: string; disabled?: boolean; className?: string;
}) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className={`press w-full rounded-2xl px-5 py-3.5 text-lg font-black shadow-[0_5px_0_rgb(0_0_0/0.15)] disabled:opacity-50 ${color} ${className}`}
        >
            {children}
        </button>
    );
}

export function ThemeBadge({ theme }: { theme: "jardin" | "poubelle" | "libre" }) {
    const styles = {
        jardin: "bg-green-100 text-green-800",
        poubelle: "bg-blue-100 text-blue-800",
        libre: "bg-violet-100 text-violet-800",
    } as const;
    const label = { jardin: "Jardin", poubelle: "Poubelle", libre: "Libre" }[theme];
    return <span className={`rounded-lg px-2.5 py-0.5 text-sm font-extrabold ${styles[theme]}`}>{label}</span>;
}

/** Sur téléphone tenu debout : conseille de le tourner (Coder et Contrôler se tiennent à l'horizontale). */
export function RotateHint() {
    const [hidden, setHidden] = useState(false);
    const [portrait, setPortrait] = useState(() => window.matchMedia("(orientation: portrait) and (max-width: 700px)").matches);
    useEffect(() => {
        const mq = window.matchMedia("(orientation: portrait) and (max-width: 700px)");
        const on = () => setPortrait(mq.matches);
        mq.addEventListener("change", on);
        return () => mq.removeEventListener("change", on);
    }, []);
    if (!portrait || hidden) return null;
    return (
        <div className="flex items-center gap-3 rounded-2xl bg-amber-100 px-4 py-2 text-sm font-bold text-amber-900">
            <span className="text-2xl">📱↻</span>
            <span>Tourne ton téléphone à l'horizontale : tu auras plus de place.</span>
            <button onClick={() => setHidden(true)} className="ml-auto rounded-full bg-white px-3 py-1 text-xs font-black">OK</button>
        </div>
    );
}
