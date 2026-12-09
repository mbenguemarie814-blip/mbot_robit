// ─── Étape 4 : Activité ─────────────────────────────────────────────────────
// « classer »  : on touche une carte, puis la catégorie où elle va.
// « ordonner » : on touche les blocs dans le bon ordre ; le programme se
//               construit à droite, avec la forme des blocs de Coder.
// Tout marche au toucher, à la souris et au clavier (pas de glisser-déposer).

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { hatPath, stackPath, strokeOf, HAT_BUMP, ARM } from "@/coder/shapes";
import type { Activite as ActiviteDef } from "../../donnees/seances";
import type { EtapeProps } from "../Lecteur";

export function Activite({ projet }: EtapeProps) {
    const a = projet.activite;
    return a.type === "classer" ? <Classer a={a} /> : <Ordonner a={a} />;
}

/** Message en bas de l'activité (lu par les lecteurs d'écran). */
function Message({ m }: { m: { ton: "ok" | "oups" | "info"; texte: string } | null }) {
    const style = m?.ton === "ok" ? "bg-[#E7F9EE] text-[#14632F]" : m?.ton === "oups" ? "bg-[#FFF1E0] text-[#9A4A00]" : "bg-[#EEF4FF] text-[#1E4FB8]";
    return (
        <p aria-live="polite" className={`m-0 min-h-11 rounded-2xl px-4 py-2.5 text-[15px] font-extrabold ${m ? style : ""}`}>
            {m?.texte}
        </p>
    );
}

// ─── Classer ────────────────────────────────────────────────────────────────

type Classer = Extract<ActiviteDef, { type: "classer" }>;

/** Colonnes des catégories : 4 côte à côte, ou 2 × 2 si la place manque. */
const COLONNES: Record<number, string> = {
    1: "grid-cols-1",
    2: "grid-cols-2",
    3: "grid-cols-3 @max-[520px]:grid-cols-1",
    4: "grid-cols-4 @max-[640px]:grid-cols-2",
};

function Classer({ a }: { a: Classer }) {
    const [rangees, setRangees] = useState<Record<number, string>>({});
    const [choisie, setChoisie] = useState<number | null>(null);
    const [msg, setMsg] = useState<Parameters<typeof Message>[0]["m"]>({ ton: "info", texte: "👆 Touche une carte, puis touche l'endroit où elle va." });
    const restantes = a.cartes.map((c, i) => ({ ...c, i })).filter((c) => !(c.i in rangees));
    const fini = restantes.length === 0;

    const ranger = (cat: string) => {
        if (choisie === null) { setMsg({ ton: "info", texte: "👆 Touche d'abord une carte." }); return; }
        const carte = a.cartes[choisie];
        if (carte.categorie === cat) {
            const n = { ...rangees, [choisie]: cat };
            setRangees(n);
            setChoisie(null);
            setMsg(Object.keys(n).length === a.cartes.length
                ? { ton: "ok", texte: "🎉 Bravo ! Tout est bien rangé." }
                : { ton: "ok", texte: `✓ Bien joué : « ${carte.nom} » est à sa place.` });
        } else {
            setMsg({ ton: "oups", texte: `Pas tout à fait… « ${carte.nom} » ne va pas là. Essaie un autre endroit !` });
        }
    };
    const recommencer = () => { setRangees({}); setChoisie(null); setMsg({ ton: "info", texte: "👆 Touche une carte, puis touche l'endroit où elle va." }); };

    return (
        <div className="@container flex min-h-0 flex-1 flex-col gap-3">
            <ul aria-label="Les cartes à ranger" className="m-0 flex min-h-[52px] list-none flex-wrap gap-2.5 p-0">
                {restantes.map((c) => (
                    <li key={c.i}>
                        <button
                            onClick={() => { setChoisie(c.i === choisie ? null : c.i); setMsg(null); }}
                            aria-pressed={c.i === choisie}
                            className={`ge-btn flex min-h-[52px] items-center gap-2 rounded-2xl border-2 bg-white px-4 text-[16px] font-extrabold shadow-[0_4px_10px_rgb(27_58_92/0.08)] ${c.i === choisie ? "-translate-y-1 border-[#F59E0B] bg-[#FFF8E6] ring-4 ring-[#F59E0B]/25" : "border-[#E2E9F2]"}`}
                        >
                            <span aria-hidden="true" className="text-2xl">{c.icone}</span> {c.nom}
                            {c.i === choisie && <span className="sr-only"> (choisie)</span>}
                        </button>
                    </li>
                ))}
                {fini && (
                    <li>
                        <button onClick={recommencer} className="ge-btn min-h-[52px] rounded-2xl bg-[#EEF4FF] px-5 text-[16px] font-black text-[#1E4FB8]">↺ Recommencer</button>
                    </li>
                )}
            </ul>
            <div className={`grid min-h-0 flex-1 auto-rows-fr gap-3 ${COLONNES[Math.min(a.categories.length, 4)]}`}>
                {a.categories.map((cat) => {
                    const dedans = a.cartes.map((c, i) => ({ ...c, i })).filter((c) => rangees[c.i] === cat.id);
                    return (
                        <button
                            key={cat.id}
                            onClick={() => ranger(cat.id)}
                            aria-label={`Ranger dans : ${cat.nom}${dedans.length ? ` (déjà ${dedans.length})` : ""}`}
                            className={`flex min-h-0 flex-col items-stretch gap-2 overflow-y-auto overflow-x-hidden rounded-[22px] border-[3px] border-dashed p-3 text-left transition-colors ${choisie !== null ? "hover:brightness-95" : ""}`}
                            style={{ borderColor: cat.couleur, background: `color-mix(in srgb, ${cat.couleur} 7%, white)` }}
                        >
                            <span className="text-center text-[clamp(15px,2.2dvh,18px)] font-black" style={{ color: strokeOf(cat.couleur) }}>{cat.nom}</span>
                            {dedans.map((c) => (
                                <span key={c.i} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-[15px] font-extrabold shadow-[0_2px_6px_rgb(27_58_92/0.08)]">
                                    <span aria-hidden="true" className="text-xl">{c.icone}</span>
                                    <span className="min-w-0 flex-1">{c.nom}</span>
                                    <span aria-hidden="true" className="font-black text-[#16803D]">✓</span>
                                </span>
                            ))}
                        </button>
                    );
                })}
            </div>
            <Message m={msg} />
        </div>
    );
}

// ─── Ordonner ───────────────────────────────────────────────────────────────

type Ordonner = Extract<ActiviteDef, { type: "ordonner" }>;

/** Couleur et forme d'un bloc d'après son texte (mêmes couleurs que Coder). */
function genreBloc(texte: string): { couleur: string; chapeau: boolean; ouvre: boolean; clair: boolean } {
    const t = texte.toLowerCase();
    if (t.startsWith("quand")) return { couleur: "var(--color-blk-events)", chapeau: true, ouvre: false, clair: true };
    if (/^(répéter|si |attendre|toujours)/.test(t)) return { couleur: "var(--color-blk-control)", chapeau: false, ouvre: /^(répéter|si )/.test(t), clair: true };
    if (/^(dire|penser|montrer|cacher)/.test(t)) return { couleur: "var(--color-blk-looks)", chapeau: false, ouvre: false, clair: false };
    if (/^(ajouter|mettre)/.test(t)) return { couleur: "var(--color-blk-variables)", chapeau: false, ouvre: false, clair: true };
    if (/^(avancer|tourner|aller)/.test(t) && !/servo/.test(t)) return { couleur: "var(--color-blk-motion)", chapeau: false, ouvre: false, clair: false };
    return { couleur: "var(--color-blk-robot)", chapeau: false, ouvre: false, clair: false };
}

/** Mélange stable (le même à chaque visite) et jamais déjà dans l'ordre. */
function melanger(n: number, graine: string): number[] {
    let h = 0;
    for (const ch of graine) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const ordre = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) {
        h = (h * 1103515245 + 12345) >>> 0;
        const j = h % (i + 1);
        [ordre[i], ordre[j]] = [ordre[j], ordre[i]];
    }
    if (ordre.every((v, i) => v === i) && n > 1) ordre.push(ordre.shift()!);
    return ordre;
}

/** Bloc dessiné comme dans Coder : un seul contour SVG à la taille du texte. */
function Bloc({ texte, className = "" }: { texte: string; className?: string }) {
    const g = genreBloc(texte);
    const ref = useRef<HTMLSpanElement>(null);
    const [taille, setTaille] = useState({ w: 0, h: 0 });
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        const mesurer = () => setTaille({ w: el.offsetWidth, h: el.offsetHeight });
        mesurer();
        const ro = new ResizeObserver(mesurer);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);
    const haut = g.chapeau ? HAT_BUMP : 0;
    return (
        <span ref={ref} className={`relative inline-flex min-h-12 items-center px-4 text-[16px] font-extrabold ${g.clair ? "text-[#3A2400]" : "text-white"} ${className}`} style={{ paddingTop: haut + 8, paddingBottom: 10 }}>
            {taille.w > 0 && (
                <svg aria-hidden="true" className="pointer-events-none absolute left-0 top-0 overflow-visible" width={taille.w} height={taille.h}>
                    <path d={g.chapeau ? hatPath(taille.w, taille.h) : stackPath(taille.w, taille.h)} fill={g.couleur} stroke={strokeOf(g.couleur)} strokeWidth={1.5} />
                </svg>
            )}
            <span className="relative">{texte}</span>
        </span>
    );
}

function Ordonner({ a }: { a: Ordonner }) {
    const blocs = a.blocsDansLOrdre;
    const melange = useMemo(() => melanger(blocs.length, blocs.join("|")), [blocs]);
    const [poses, setPoses] = useState(0); // nombre de blocs déjà placés (dans l'ordre)
    const [secoue, setSecoue] = useState<number | null>(null);
    const [msg, setMsg] = useState<Parameters<typeof Message>[0]["m"]>({ ton: "info", texte: "👆 Touche les blocs dans le bon ordre pour construire le programme." });
    const fini = poses === blocs.length;

    const toucher = (i: number) => {
        if (i === poses) {
            setPoses(poses + 1);
            setMsg(poses + 1 === blocs.length
                ? { ton: "ok", texte: "🎉 Bravo ! Ton programme est complet." }
                : { ton: "ok", texte: `✓ Oui ! Quel bloc vient ensuite ?` });
        } else {
            setSecoue(i);
            setTimeout(() => setSecoue(null), 450);
            setMsg({ ton: "oups", texte: poses === 0
                ? "Pas encore… Quel bloc fait démarrer le programme ?"
                : `Pas encore… Quel bloc vient juste après « ${blocs[poses - 1]} » ?` });
        }
    };

    // Retrait dans le programme : un bloc « répéter » ou « si » ouvre un C
    const niveaux: number[] = [];
    blocs.reduce((n, b, i) => { niveaux[i] = n; return n + (genreBloc(b).ouvre ? 1 : 0); }, 0);

    return (
        <div className="@container flex min-h-0 flex-1 flex-col gap-3">
            <div className="flex min-h-0 flex-1 gap-5 @max-[600px]:flex-col @max-[600px]:gap-3">
                <div className="flex w-[44%] shrink-0 flex-col gap-2 @max-[600px]:w-auto">
                    <p className="m-0 text-[12.5px] font-black uppercase text-[#8A9AB0]">Les blocs mélangés</p>
                    <ul aria-label="Les blocs mélangés" className="m-0 flex list-none flex-col items-start gap-2.5 p-0">
                        {melange.filter((i) => i >= poses).map((i) => (
                            <li key={i}>
                                <button onClick={() => toucher(i)} className={`ge-btn rounded-md ${secoue === i ? "ge-secoue" : ""}`} aria-label={`Bloc « ${blocs[i]} »`}>
                                    <Bloc texte={blocs[i]} />
                                </button>
                            </li>
                        ))}
                        {fini && (
                            <li>
                                <button onClick={() => { setPoses(0); setMsg({ ton: "info", texte: "👆 Touche les blocs dans le bon ordre pour construire le programme." }); }} className="ge-btn min-h-12 rounded-2xl bg-[#EEF4FF] px-5 text-[16px] font-black text-[#1E4FB8]">
                                    ↺ Recommencer
                                </button>
                            </li>
                        )}
                    </ul>
                </div>
                <div
                    className="flex min-h-[150px] min-w-0 flex-1 flex-col gap-2 overflow-y-auto rounded-[22px] border-2 border-[#E2E9F2] p-4"
                    style={{ background: "radial-gradient(circle, #D5DEEA 1px, transparent 1.2px) 0 0 / 18px 18px, #F8FAFD" }}
                >
                    <p className="m-0 text-[12.5px] font-black uppercase text-[#8A9AB0]">Ton programme</p>
                    <ol aria-label="Ton programme" className="m-0 flex list-none flex-col items-start p-0">
                        {blocs.slice(0, poses).map((b, i) => (
                            <li key={b} className="-mb-[3px] flex" style={{ marginLeft: niveaux[i] * ARM }}>
                                <Bloc texte={b} />
                            </li>
                        ))}
                    </ol>
                    {poses === 0 && <p className="m-0 mt-2 text-[14px] font-bold text-[#8A9AB0]">Les blocs touchés viennent s'emboîter ici.</p>}
                </div>
            </div>
            <Message m={msg} />
        </div>
    );
}
