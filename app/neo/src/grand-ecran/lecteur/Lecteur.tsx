// ─── Lecteur de séance (grand écran) ────────────────────────────────────────
// Adresse : #/apprendre/<séance>/<étape>  (étape = intro, video, lecon, act,
// quiz, mission, bilan). Le contenu vient de seances.json.
//
//   barre du haut : ← Mon parcours · séance · 7 onglets · Jardin / Poubelle
//   au centre     : l'étape  |  à droite : Néo et « Néo te dit »
//   en bas        : ← Étape précédente · Étape x sur 7 · Étape suivante →

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ETAPES, type ContenuProjet, type ContenuSeance, type EtapeId, type SeanceGE, type Theme } from "../donnees/seances";
import { marquerEtapesFaites, useEtapesFaites, useProgression } from "../progression";
import { lienSeance } from "../apprendre/PageApprendre";
import { Intro } from "./etapes/Intro";
import { Video } from "./etapes/Video";
import { Lecon } from "./etapes/Lecon";
import { Activite } from "./etapes/Activite";
import { Quiz } from "./etapes/Quiz";

/** Pose de Néo et couleur de la colonne de droite, selon l'étape. */
const POSE: Record<EtapeId, { image: string; alt: string; fond: string }> = {
    intro: { image: "neo-presente.png", alt: "Néo te présente la séance", fond: "linear-gradient(180deg,#EFFCF3,#DDF7E6)" },
    video: { image: "neo-question.png", alt: "Néo regarde la vidéo avec toi", fond: "linear-gradient(180deg,#EEF4FF,#DCE8FF)" },
    lecon: { image: "neo-lit.png", alt: "Néo lit la leçon", fond: "linear-gradient(180deg,#FFF8DD,#FFEDB0)" },
    act: { image: "neo-code.png", alt: "Néo fait l'activité", fond: "linear-gradient(180deg,#F4EEFF,#E6DAFF)" },
    quiz: { image: "neo-question.png", alt: "Néo se pose une question", fond: "linear-gradient(180deg,#FFF0F7,#FFE0EE)" },
    mission: { image: "neo-tablette.png", alt: "Néo avec sa tablette", fond: "linear-gradient(180deg,#F4EEFF,#E6DAFF)" },
    bilan: { image: "neo-saute.png", alt: "Néo saute de joie", fond: "linear-gradient(180deg,#FFF8DD,#FFEDB0)" },
};

/** Titre affiché en haut de chaque étape (tiré du JSON quand il existe). */
function titreEtape(id: EtapeId, p: ContenuProjet): string {
    switch (id) {
        case "intro": return "L'histoire du jour";
        case "video": return p.video.titre;
        case "lecon": return "Les 3 idées à comprendre";
        case "act": return p.activite.titre;
        case "quiz": return "Petit quiz";
        case "mission": return p.mission.titre;
        case "bilan": return "Bilan de la séance";
    }
}

export interface EtapeProps {
    seance: ContenuSeance;
    projet: ContenuProjet;
    theme: Theme;
    /** Kit Scratch de l'app pour ce projet (image, bouton « Ouvrir dans Scratch »). */
    kit?: string;
}

export function Lecteur({ seance, etape, contenu }: { seance: SeanceGE; etape: EtapeId; contenu: ContenuSeance }) {
    const { theme: themeBinome } = useProgression();
    const [theme, setTheme] = useState<Theme>(themeBinome);
    const i = Math.max(0, ETAPES.findIndex((e) => e.id === etape));
    const e = ETAPES[i];
    const projet = contenu.projets[theme];
    const faites = useEtapesFaites(seance.n);

    // Arriver sur une étape = les étapes d'avant sont faites (retenu pendant la visite)
    useEffect(() => { marquerEtapesFaites(seance.n, i); }, [seance.n, i]);

    const aller = (j: number) => lienSeance(seance.n, ETAPES[j].id);
    const suivante = ETAPES[i + 1];
    const terminer = () => { marquerEtapesFaites(seance.n, 7); lienSeance(seance.n); };

    return (
        <div className="ge-lecteur flex h-full flex-col gap-[clamp(8px,1.4dvh,14px)] pb-[clamp(10px,2dvh,20px)]">
            {/* ── Barre du haut ── */}
            <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 xl:flex-nowrap">
                <button onClick={() => lienSeance(seance.n)} className="ge-btn flex h-12 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-4 text-[15px] font-black shadow-[0_6px_14px_rgb(27_58_92/0.08)]">
                    <span aria-hidden="true">←</span> Mon parcours
                </button>
                <div className="flex min-w-[170px] flex-1 flex-col leading-tight xl:max-w-[260px]">
                    <span className="text-[13px] font-black text-[#B45309]">SÉANCE {seance.n} · {contenu.motARetenir}</span>
                    <span className="line-clamp-2 text-[clamp(16px,2.2dvh,19px)] font-black">{contenu.titre}</span>
                </div>
                <div className="ge-lecteur-onglets mx-auto">
                    <Onglets actif={i} faites={faites} onChoisir={aller} />
                </div>
                <ChoixTheme theme={theme} onChange={setTheme} />
            </div>

            {/* ── L'étape + la colonne de Néo ── */}
            <div className="flex min-h-0 flex-1 overflow-hidden rounded-[32px] bg-white shadow-[0_14px_30px_rgb(27_58_92/0.10)]">
                <section aria-labelledby="ge-titre-etape" className="flex min-w-0 flex-1 flex-col gap-[clamp(6px,1.2dvh,12px)] overflow-y-auto px-[clamp(20px,2.4vw,32px)] py-[clamp(14px,2.6dvh,26px)]">
                    <div className="flex items-center gap-3">
                        <span className="rounded-full bg-[#F59E0B] px-3 py-1 text-[13px] font-black uppercase text-white"><span aria-hidden="true">{e.icone}</span> {e.nom}</span>
                        <span className="text-[13px] font-extrabold text-[#8A9AB0]"><span aria-hidden="true">⏱️</span> {e.duree}</span>
                    </div>
                    <h1 id="ge-titre-etape" className="m-0 text-[clamp(24px,3.6dvh,32px)] font-black leading-tight">{titreEtape(e.id, projet)}</h1>
                    <ContenuEtape key={`${e.id}-${theme}`} etape={e.id} seance={contenu} projet={projet} theme={theme} kit={seance.kits[theme]} />
                </section>
                <aside aria-label="Néo te dit" className="ge-lecteur-neo relative flex w-[clamp(200px,20vw,290px)] shrink-0 flex-col justify-between p-5" style={{ background: POSE[e.id].fond }}>
                    <div className="rounded-[18px] bg-white px-4 py-3 shadow-[0_8px_18px_rgb(27_58_92/0.10)]" aria-live="polite">
                        <p className="m-0 text-[12px] font-black uppercase text-[#16803D]">Néo te dit</p>
                        <p className="m-0 mt-1 text-[15px] font-extrabold leading-snug text-[#1B3A5C]">{e.conseilNeo}</p>
                    </div>
                    <img src={`/assets/grand-ecran/${POSE[e.id].image}`} alt={POSE[e.id].alt} className="ge-flotte mx-auto max-h-[55%] min-h-0 object-contain drop-shadow-[0_14px_18px_rgb(27_58_92/0.2)]" />
                </aside>
            </div>

            {/* ── Boutons du bas ── */}
            <div className="flex shrink-0 items-center gap-4">
                <button
                    onClick={() => aller(i - 1)}
                    disabled={i === 0}
                    className="ge-btn h-[52px] shrink-0 rounded-full bg-white px-6 text-[16px] font-black text-[#1B3A5C] shadow-[0_6px_0_#D5DEEA] disabled:text-[#B6C2D2] disabled:shadow-[0_6px_0_#EEF2F7]"
                >
                    <span aria-hidden="true">←</span> Étape précédente
                </button>
                <div className="mx-auto flex w-[min(320px,30%)] flex-col items-center gap-1.5">
                    <span className="text-sm font-black text-[#4A6480]">Étape {i + 1} sur 7</span>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-white" role="progressbar" aria-valuemin={1} aria-valuemax={7} aria-valuenow={i + 1} aria-label="Avancement dans la séance">
                        <div className="h-full rounded-full bg-gradient-to-r from-[#16803D] to-[#4ADE80]" style={{ width: `${((i + 1) / 7) * 100}%` }} />
                    </div>
                </div>
                {suivante ? (
                    <button onClick={() => aller(i + 1)} className="ge-btn h-[52px] shrink-0 rounded-full bg-[#FACC15] px-7 text-[17px] font-black text-[#3A2400] shadow-[0_6px_0_#D9A400]">
                        Étape suivante&nbsp;: {suivante.nom} <span aria-hidden="true">→</span>
                    </button>
                ) : (
                    <button onClick={terminer} className="ge-btn h-[52px] shrink-0 rounded-full bg-[#16A34A] px-7 text-[17px] font-black text-white shadow-[0_6px_0_#15803D]">
                        ✓ Terminer et revenir au parcours
                    </button>
                )}
            </div>
        </div>
    );
}

// ─── Les 7 onglets (clavier : ← → Début Fin) ────────────────────────────────

function Onglets({ actif, faites, onChoisir }: { actif: number; faites: number; onChoisir: (i: number) => void }) {
    const refs = useRef<(HTMLButtonElement | null)[]>([]);
    const clavier = (ev: KeyboardEvent) => {
        const j = ev.key === "ArrowRight" ? Math.min(6, actif + 1)
            : ev.key === "ArrowLeft" ? Math.max(0, actif - 1)
            : ev.key === "Home" ? 0 : ev.key === "End" ? 6 : null;
        if (j === null) return;
        ev.preventDefault();
        onChoisir(j);
        requestAnimationFrame(() => refs.current[j]?.focus());
    };
    return (
        <div role="tablist" aria-label="Les 7 étapes" onKeyDown={clavier} className="flex items-center gap-1 rounded-full bg-white p-1.5 shadow-[0_6px_14px_rgb(27_58_92/0.08)]">
            {ETAPES.map((e, j) => {
                const on = j === actif, fait = j < faites && !on;
                return (
                    <button
                        key={e.id}
                        ref={(el) => { refs.current[j] = el; }}
                        role="tab"
                        aria-selected={on}
                        tabIndex={on ? 0 : -1}
                        onClick={() => onChoisir(j)}
                        className={`flex h-11 items-center gap-1 whitespace-nowrap rounded-full px-3 text-[14px] font-black transition-colors max-[1500px]:px-2.5 max-[1500px]:text-[13.5px] max-xl:px-2 max-xl:text-[13px] ${on ? "bg-[#F59E0B] text-white" : fait ? "bg-[#E7F9EE] text-[#16803D]" : "text-[#4A6480] hover:bg-[#F3F6FA]"}`}
                    >
                        <span aria-hidden="true">{fait ? "✓" : e.icone}</span>
                        <span className="ge-onglet-nom">{e.nom}</span>
                        {fait && <span className="sr-only"> (faite)</span>}
                    </button>
                );
            })}
        </div>
    );
}

// ─── Jardin / Poubelle ──────────────────────────────────────────────────────

function ChoixTheme({ theme, onChange }: { theme: Theme; onChange: (t: Theme) => void }) {
    const opt = (t: Theme, label: string, icone: string, couleur: string) => (
        <button
            onClick={() => onChange(t)}
            aria-pressed={theme === t}
            className={`flex h-11 items-center gap-1.5 rounded-full px-4 text-[15px] font-black ${theme === t ? "text-white" : "text-[#4A6480] hover:bg-[#F3F6FA]"}`}
            style={theme === t ? { background: couleur } : undefined}
        >
            <span aria-hidden="true">{icone}</span> {label}
        </button>
    );
    return (
        <div role="group" aria-label="Projet" className="flex shrink-0 items-center gap-1 rounded-full bg-white p-1.5 shadow-[0_6px_14px_rgb(27_58_92/0.08)]">
            {opt("jardin", "Jardin", "🌱", "#16803D")}
            {opt("poubelle", "Poubelle", "🗑️", "#2563EB")}
        </div>
    );
}

// ─── Le contenu de l'étape (rempli étape par étape) ─────────────────────────

function ContenuEtape({ etape, ...p }: { etape: EtapeId } & EtapeProps): ReactNode {
    switch (etape) {
        case "intro": return <Intro {...p} />;
        case "video": return <Video {...p} />;
        case "lecon": return <Lecon {...p} />;
        case "act": return <Activite {...p} />;
        case "quiz": return <Quiz {...p} />;
    }
    return (
        <div className="grid flex-1 place-items-center rounded-3xl border-2 border-dashed border-[#1B3A5C]/15 p-6 text-center">
            <p className="m-0 font-bold text-[#8A9AB0]">Le contenu de l'étape « {ETAPES.find((x) => x.id === etape)?.nom} » arrive à la prochaine étape du chantier.</p>
        </div>
    );
}
