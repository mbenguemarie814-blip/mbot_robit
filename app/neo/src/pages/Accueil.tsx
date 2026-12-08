// ─── Écran d'entrée et accueil (6 tuiles, comme la maquette) ────────────────

import type { ReactNode } from "react";
import { Bluetooth, Lightbulb, Star, Heart, Sparkles, UserRound } from "lucide-react";
import { Neo } from "@/components/ui";
import { go, type Route } from "@/lib/router";
import { useEquipe } from "@/lib/store";
import { seance } from "@/data/seances";
import { useRobot } from "@/hooks/use-robot";

export function Splash() {
    return (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-[#26a45f] via-[#16884a] to-[#12775a]">
            <div className="relative grid size-72 place-items-center rounded-full bg-white/10">
                <div className="absolute inset-8 rounded-full bg-white/10" />
                <Neo className="floaty relative size-52 drop-shadow-2xl" />
            </div>
            <div className="absolute bottom-16 flex flex-col items-center gap-4">
                <div className="flex items-center gap-3">
                    <span className="grid size-14 place-items-center rounded-full bg-white text-3xl">🌱</span>
                    <span className="text-5xl font-black text-white">Néo</span>
                </div>
                <div className="flex gap-2">
                    {[0, 1, 2].map((i) => (
                        <span key={i} className="size-3 rounded-full bg-white" style={{ animation: `dots 1.2s ${i * 0.2}s infinite` }} />
                    ))}
                </div>
            </div>
        </div>
    );
}

export function Accueil() {
    const equipe = useEquipe();
    const s = seance(equipe.seance);
    const { isConnected, robot } = useRobot();

    return (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 pb-10 pt-6">
            <header className="flex items-center gap-4">
                <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full bg-white shadow">
                    <Neo className="size-14" />
                </div>
                <div className="min-w-0">
                    <h1 className="text-3xl font-black leading-none">Néo</h1>
                    <p className="font-bold text-ink-soft">Jardin & Poubelle intelligents</p>
                </div>
                <div className="ml-auto flex gap-3">
                    <button aria-label="Mon équipe" onClick={() => go({ page: "profil" })} className="press grid size-12 place-items-center rounded-full bg-white shadow">
                        <UserRound className="size-6" />
                    </button>
                    <button
                        aria-label={isConnected ? `Connecté à ${robot?.nickname ?? robot?.name}` : "Robot non connecté"}
                        onClick={() => go({ page: "connecter" })}
                        className="press relative grid size-12 place-items-center rounded-full bg-white shadow"
                    >
                        <Bluetooth className="size-6" />
                        <span className={`absolute right-0.5 top-0.5 size-3.5 rounded-full border-2 border-white ${isConnected ? "bg-emerald-500" : "bg-red-500"}`} />
                    </button>
                </div>
            </header>

            <button onClick={() => go({ page: equipe.name ? "apprendre" : "commencer" })} className="press flex items-center gap-4 rounded-3xl bg-white/90 p-4 text-left shadow-sm">
                <Neo className="size-16 shrink-0" />
                <div>
                    <p className="text-xl font-black leading-tight">
                        {equipe.eleve1 && equipe.eleve2 ? `Salut, ${equipe.eleve1} et ${equipe.eleve2} !` : equipe.name ? `Salut, équipe ${equipe.name} !` : "Salut ! Comment vous appelez-vous ?"}
                    </p>
                    <p className="font-bold text-ink-soft">Séance {s.n} : {s.step === s.title ? s.title : s.step.toLowerCase()}</p>
                </div>
            </button>

            <div className="grid grid-cols-2 gap-4">
                <Tile to={{ page: "commencer" }} title="Commencer" bg="bg-tile-blue">
                    <span className="absolute left-4 top-16 rounded-full bg-white px-3 py-1 text-base font-black text-tile-blue shadow">Salut !</span>
                    <Neo className="absolute -bottom-2 right-1 size-32 sm:size-40" />
                    <Sparkles className="absolute bottom-10 left-5 size-5 text-yellow-300" />
                </Tile>
                <Tile to={{ page: "connecter" }} title="Connecter" bg="bg-tile-teal">
                    <div className="absolute bottom-6 left-5 h-24 w-16 rotate-[-8deg] rounded-xl bg-white p-1.5 shadow-lg sm:h-28 sm:w-20">
                        <div className="h-3/5 rounded-lg bg-teal-50" />
                        <div className="mx-auto mt-2 h-2 w-3/4 rounded-full bg-teal-600" />
                    </div>
                    <span className="absolute right-6 top-14 grid size-9 place-items-center rounded-full bg-blue-600 ring-4 ring-white/80"><Bluetooth className="size-5 text-white" /></span>
                    <Neo className="absolute -bottom-1 right-1 size-24 sm:size-28" />
                </Tile>
                <Tile to={{ page: "controler" }} title="Contrôler" bg="bg-tile-green">
                    <div className="absolute bottom-6 left-4 right-10 rounded-2xl bg-white p-2.5 shadow-lg">
                        <div className="flex h-10 items-end gap-1">
                            {["bg-red-400", "bg-orange-400", "bg-yellow-400", "bg-green-500", "bg-blue-500", "bg-violet-500"].map((c, i) => (
                                <span key={c} className={`w-2.5 rounded-full ${c}`} style={{ height: `${50 + ((i * 37) % 50)}%` }} />
                            ))}
                        </div>
                        <div className="mt-2 flex items-center gap-2 text-xl">✚ <span className="grid size-6 place-items-center rounded-full bg-green-600 text-xs text-white">▶</span></div>
                    </div>
                    <Neo className="absolute -bottom-1 -right-1 size-20 sm:size-24" />
                </Tile>
                <Tile to={{ page: "coder" }} title="Coder" bg="bg-tile-violet">
                    <div className="absolute bottom-7 left-4 right-12 space-y-1.5 rounded-2xl bg-white p-3 shadow-lg">
                        {["w-4/5 bg-yellow-400", "w-full bg-orange-400", "w-3/4 bg-blue-500", "w-4/5 bg-fuchsia-500", "w-3/5 bg-green-500"].map((c) => <div key={c} className={`h-2.5 rounded-full ${c}`} />)}
                    </div>
                    <span className="absolute right-4 top-14 text-2xl">🚩</span>
                    <Neo className="absolute -bottom-1 -right-1 size-20 sm:size-24" />
                </Tile>
                <Tile to={{ page: "apprendre" }} title="Apprendre" bg="bg-tile-yellow" dark>
                    <span className="absolute left-4 top-16 grid size-9 place-items-center rounded-full bg-violet-600"><Star className="size-5 fill-yellow-300 text-yellow-300" /></span>
                    <span className="absolute right-4 top-16 grid size-9 place-items-center rounded-full bg-white"><Lightbulb className="size-5 text-amber-500" /></span>
                    <div className="absolute bottom-4 left-1/2 flex h-14 w-36 -translate-x-1/2 rounded-b-lg bg-white shadow-lg">
                        <div className="flex-1 space-y-1.5 border-r p-2"><div className="h-1.5 rounded bg-slate-300" /><div className="h-1.5 rounded bg-slate-300" /></div>
                        <div className="flex-1 p-1.5 text-sm font-black text-green-600">✓ ─<br />✓ ─</div>
                    </div>
                    <Neo className="absolute bottom-14 left-1/2 size-16 -translate-x-1/2 sm:size-20" />
                </Tile>
                <Tile to={{ page: "projets" }} title="Mes projets" bg="bg-tile-pink">
                    <div className="absolute bottom-7 left-4 grid h-24 w-20 rotate-[-6deg] place-items-center rounded-xl bg-white text-4xl shadow-lg">🪴</div>
                    <div className="absolute bottom-4 left-20 grid h-24 w-20 rotate-[4deg] place-items-center rounded-xl bg-white text-4xl shadow-lg">🗑️</div>
                    <span className="absolute right-4 top-14 grid size-9 place-items-center rounded-full bg-white"><Heart className="size-5 fill-pink-500 text-pink-500" /></span>
                    <Neo className="absolute -bottom-1 -right-1 size-16 sm:size-20" />
                </Tile>
            </div>
        </div>
    );
}

function Tile({ to, title, bg, dark = false, children }: { to: Route; title: string; bg: string; dark?: boolean; children: ReactNode }) {
    return (
        <button
            onClick={() => go(to)}
            className={`press relative aspect-[0.9] overflow-hidden rounded-[28px] text-left shadow-[0_10px_25px_-10px_rgb(0_0_0/0.35)] ${bg}`}
        >
            <span className="pointer-events-none absolute -bottom-10 -right-10 size-40 rounded-full bg-white/10" />
            <span className={`absolute left-4 top-3 text-2xl font-black sm:left-5 sm:top-4 sm:text-3xl ${dark ? "text-amber-950" : "text-white"}`}>{title}</span>
            {children}
        </button>
    );
}
