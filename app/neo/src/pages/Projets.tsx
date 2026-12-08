// ─── Mes projets ────────────────────────────────────────────────────────────

import { useState } from "react";
import { Lock, Plus, Trash2 } from "lucide-react";
import { BackButton, Neo, ThemeBadge } from "@/components/ui";
import { TEMPLATES } from "@/data/projects";
import type { Project, Status, Theme } from "@/coder/model";
import { go } from "@/lib/router";
import { deleteProject, newBlankProject, useEquipe, useProjects } from "@/lib/store";

type Filter = "tous" | "jardin" | "poubelle";

interface CardData {
    id: string;
    title: string;
    theme: Theme;
    seance?: number;
    thumb?: string;
    status: Status;
    locked: boolean;
    custom: boolean;
}

export function Projets() {
    const projects = useProjects();
    const equipe = useEquipe();
    const [filter, setFilter] = useState<Filter>("tous");

    const cards: CardData[] = [
        ...TEMPLATES.map((t) => ({
            id: t.id, title: t.title, theme: t.theme, seance: t.seance, thumb: t.thumb,
            status: projects[t.id]?.status ?? "nouveau",
            locked: t.seance > equipe.seance && !equipe.enseignant,
            custom: false,
        })),
        ...Object.values(projects)
            .filter((p: Project) => p.theme === "libre")
            .sort((a, b) => b.updatedAt - a.updatedAt)
            .map((p) => ({ id: p.id, title: p.title, theme: p.theme, status: p.status, locked: false, custom: true })),
    ];
    const shown = cards.filter((c) => filter === "tous" || c.theme === filter);
    const done = cards.filter((c) => c.status === "terminé").length;

    return (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 pb-10 pt-4">
            <header className="flex flex-wrap items-center gap-3">
                <BackButton />
                <h1 className="text-3xl font-black">Mes projets</h1>
                <div className="flex rounded-full bg-white p-1 shadow-sm">
                    {(["tous", "jardin", "poubelle"] as Filter[]).map((f) => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`rounded-full px-4 py-2 font-black capitalize ${filter === f ? "bg-ink text-white" : "text-ink"}`}
                        >
                            {f}
                        </button>
                    ))}
                </div>
                <div className="flex items-center gap-1 rounded-2xl bg-white px-3 py-1 shadow-sm">
                    <span className="font-black">{done} terminé{done > 1 ? "s" : ""} !</span>
                    <Neo className="size-10" />
                </div>
                <button
                    onClick={() => { const p = newBlankProject(); go({ page: "coder", id: p.id }); }}
                    className="press ml-auto flex items-center gap-2 rounded-full bg-tile-pink px-5 py-3 font-black text-white shadow-[0_5px_0_#9d174d]"
                >
                    <Plus className="size-5" strokeWidth={3} /> Nouveau projet
                </button>
            </header>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
                {shown.map((c) => <ProjectCard key={c.id} c={c} />)}
                {filter !== "poubelle" && <ComingSoon theme="jardin" />}
                {filter !== "jardin" && <ComingSoon theme="poubelle" />}
            </div>
        </div>
    );
}

function ProjectCard({ c }: { c: CardData }) {
    const tint = c.theme === "jardin" ? "bg-green-50" : c.theme === "poubelle" ? "bg-blue-50" : "bg-violet-50";
    return (
        <div className="flex flex-col overflow-hidden rounded-3xl bg-white shadow-[0_8px_30px_-12px_rgb(30_58_95/0.25)]">
            <div className={`relative grid aspect-[4/3] place-items-center ${tint}`}>
                {c.thumb ? <img src={c.thumb} alt="" className="h-full w-full object-cover" /> : <Neo className="size-28" />}
                {c.status !== "nouveau" && (
                    <span className={`absolute right-3 top-3 rounded-full bg-white px-3 py-1 text-sm font-black shadow ${c.status === "terminé" ? "text-green-700" : "text-amber-600"}`}>
                        {c.status === "terminé" ? "Terminé" : "En cours"}
                    </span>
                )}
                {c.locked && (
                    <span className="absolute inset-0 grid place-items-center bg-white/60"><Lock className="size-10 text-stone-500" /></span>
                )}
            </div>
            <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <ThemeBadge theme={c.theme} />
                    {c.seance && <span className="font-bold text-ink-soft">Séance {c.seance}</span>}
                </div>
                <h2 className="text-base font-black leading-tight sm:text-xl">{c.title}</h2>
                <div className="mt-auto flex gap-2 pt-2">
                    <button
                        disabled={c.locked}
                        onClick={() => go({ page: "coder", id: c.id })}
                        className="press flex-1 rounded-2xl bg-slate-100 py-2.5 font-black disabled:opacity-50 sm:py-3 sm:text-lg"
                    >
                        {c.locked ? "Bientôt" : "Ouvrir"}
                    </button>
                    {c.custom && (
                        <button
                            aria-label="Supprimer"
                            onClick={() => { if (window.confirm(`Supprimer « ${c.title} » ?`)) deleteProject(c.id); }}
                            className="press grid w-12 place-items-center rounded-2xl bg-red-50 text-red-600"
                        >
                            <Trash2 className="size-5" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

function ComingSoon({ theme }: { theme: "jardin" | "poubelle" }) {
    return (
        <div className="flex flex-col overflow-hidden rounded-3xl bg-white/70 shadow-[0_8px_30px_-12px_rgb(30_58_95/0.2)]">
            <img src="/assets/projets/bientot.png" alt="" className="aspect-[4/3] w-full object-cover opacity-80" />
            <div className="flex flex-col gap-2 p-4">
                <div className="flex items-center gap-2"><ThemeBadge theme={theme} /><span className="font-bold text-ink-soft">Séance 5</span></div>
                <h2 className="text-base font-black leading-tight text-ink-soft sm:text-xl">
                    {theme === "jardin" ? "Mesurer l'humidité" : "Découvrir le servomoteur"}
                </h2>
                <p className="rounded-2xl bg-slate-100 py-3 text-center font-black text-ink-soft">À venir</p>
            </div>
        </div>
    );
}
