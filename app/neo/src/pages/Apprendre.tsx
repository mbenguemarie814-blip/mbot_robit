// ─── Apprendre : le chemin des 12 séances ───────────────────────────────────

import { useEffect, useRef, useState } from "react";
import { Check, Lock } from "lucide-react";
import { BigButton, Neo, Page } from "@/components/ui";
import { SEANCES, seance } from "@/data/seances";
import { go } from "@/lib/router";
import { useEquipe } from "@/lib/store";

const STEP_Y = 112;
const TOP = 60;
const xOf = (i: number) => (i % 2 === 0 ? 30 : 70); // en % de la largeur

export function Apprendre() {
    const equipe = useEquipe();
    const current = equipe.seance;
    const [selected, setSelected] = useState(current);
    const scroller = useRef<HTMLDivElement>(null);
    const s = seance(selected);
    const unlocked = (n: number) => n <= current || equipe.enseignant;

    useEffect(() => {
        const el = scroller.current;
        if (el) el.scrollTop = Math.max(0, TOP + (current - 1) * STEP_Y - el.clientHeight / 2);
    }, [current]);

    const height = TOP * 2 + (SEANCES.length - 1) * STEP_Y;
    const pts = SEANCES.map((_, i) => ({ x: xOf(i), y: TOP + i * STEP_Y }));
    const seg = (i: number) => {
        const a = pts[i], b = pts[i + 1];
        const my = (a.y + b.y) / 2;
        return `M${a.x} ${a.y} C${a.x} ${my} ${b.x} ${my} ${b.x} ${b.y}`;
    };

    return (
        <Page
            title="Apprendre"
            right={
                <span className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-black shadow-sm">
                    <span className="h-2.5 w-16 overflow-hidden rounded-full bg-slate-200">
                        <span className="block h-full rounded-full bg-green-500" style={{ width: `${((current - 1) / SEANCES.length) * 100}%` }} />
                    </span>
                    {current - 1} / {SEANCES.length}
                </span>
            }
        >
            <div ref={scroller} className="relative h-[46vh] min-h-80 overflow-y-auto rounded-3xl border border-white bg-gradient-to-b from-amber-50 to-green-50 shadow-inner">
                <div className="relative" style={{ height }}>
                    <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none">
                        {pts.slice(0, -1).map((_, i) => {
                            const done = i + 1 < current;
                            return (
                                <g key={i}>
                                    <path d={seg(i)} fill="none" stroke="#e7dcc4" strokeWidth="13" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 30 }} />
                                    <path d={seg(i)} fill="none" stroke={done ? "#86d99b" : "#f1e8d4"} vectorEffect="non-scaling-stroke" style={{ strokeWidth: 24 }} />
                                    <path d={seg(i)} fill="none" stroke="white" strokeDasharray="7 8" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 2.5 }} />
                                </g>
                            );
                        })}
                    </svg>
                    {SEANCES.map((se, i) => {
                        const done = se.n < current;
                        const isCur = se.n === current;
                        const open = unlocked(se.n);
                        const left = pts[i].x;
                        return (
                            <div key={se.n} className="absolute" style={{ left: `${left}%`, top: pts[i].y, transform: "translate(-50%, -50%)" }}>
                                <button
                                    onClick={() => open && setSelected(se.n)}
                                    aria-label={`Séance ${se.n} : ${se.step}`}
                                    className={`press relative grid place-items-center rounded-full font-black shadow-[0_5px_0_rgb(0_0_0/0.15)] ${isCur ? "size-[72px] bg-tile-yellow text-3xl text-amber-950 ring-4 ring-amber-400 ring-offset-4 ring-offset-amber-50" : done ? "size-14 bg-green-500 text-white" : "size-14 bg-stone-200 text-stone-500"} ${selected === se.n && !isCur ? "ring-4 ring-tile-blue" : ""}`}
                                >
                                    {done ? <Check className="size-7" strokeWidth={3.5} /> : isCur ? se.n : open ? se.n : <Lock className="size-6" />}
                                </button>
                                <span className={`absolute top-1/2 -translate-y-1/2 whitespace-nowrap text-sm font-black ${left < 50 ? "right-full mr-3" : "left-full ml-3"} ${open ? "text-ink" : "text-stone-400"}`}>
                                    {se.step}
                                </span>
                                {isCur && (
                                    <div className={`absolute top-1/2 flex -translate-y-1/2 flex-col items-center ${left < 50 ? "left-full ml-24" : "right-full mr-24"}`}>
                                        <span className="whitespace-nowrap rounded-xl bg-white px-2 py-1 text-xs font-black shadow">On est ici !</span>
                                        <Neo className="size-16" />
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="flex flex-col gap-3 rounded-3xl bg-white p-5 shadow-[0_8px_30px_-12px_rgb(30_58_95/0.25)]">
                <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-orange-700 px-2.5 py-0.5 text-sm font-black text-white">Séance {s.n}</span>
                    <span className="text-sm font-bold text-ink-soft">
                        {s.n === current ? "C'est maintenant !" : s.n < current ? "Déjà faite" : s.ready ? "Plus tard" : "À venir"}
                    </span>
                </div>
                <h2 className="text-2xl font-black">{s.title}</h2>
                {s.idee && <p className="font-bold text-ink-soft">{s.idee}</p>}
                {s.jardin && <ProjectRow theme="jardin" title={s.jardin.title} id={s.jardin.project} />}
                {s.poubelle && <ProjectRow theme="poubelle" title={s.poubelle.title} id={s.poubelle.project} />}
                {!s.jardin && s.n === 1 && (
                    <p className="font-semibold">On découvre Néo, le jardin et la poubelle intelligents, et le robot qu'on va programmer.</p>
                )}
                {s.mot && (
                    <p className="text-sm font-bold text-ink-soft">
                        Le mot à retenir : <span className="ml-1 rounded-full bg-violet-100 px-3 py-1 text-violet-800">{s.mot}</span>
                    </p>
                )}
                {s.jardin?.project && (
                    <BigButton onClick={() => go({ page: "coder", id: s.jardin!.project! })}>Commencer la séance</BigButton>
                )}
                {s.n === 1 && <BigButton onClick={() => go({ page: "commencer" })}>Rencontrer Néo</BigButton>}
            </div>
        </Page>
    );
}

function ProjectRow({ theme, title, id }: { theme: "jardin" | "poubelle"; title: string; id?: string }) {
    const jardin = theme === "jardin";
    return (
        <button
            disabled={!id}
            onClick={() => id && go({ page: "coder", id })}
            className={`press flex items-center gap-3 rounded-2xl px-4 py-3 text-left ${jardin ? "bg-green-50" : "bg-blue-50"} disabled:cursor-default disabled:opacity-70`}
        >
            <span className="text-3xl">{jardin ? "🪴" : "🗑️"}</span>
            <span>
                <span className={`block text-sm font-extrabold ${jardin ? "text-green-700" : "text-blue-700"}`}>{jardin ? "Jardin" : "Poubelle"}</span>
                <span className="font-black">{title}</span>
            </span>
            {!id && <span className="ml-auto text-xs font-bold text-ink-soft">à venir</span>}
        </button>
    );
}
