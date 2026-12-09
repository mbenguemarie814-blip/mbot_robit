// ─── Page Apprendre (grand écran) ───────────────────────────────────────────
// À gauche « Mon parcours » (12 séances) ; à droite la séance choisie :
// carte jaune, les 7 étapes, les projets Jardin / Poubelle et le mot à retenir.
// Adresse : #/apprendre (séance du jour) ou #/apprendre/<n> (une séance).

import { useSyncExternalStore } from "react";
import { useEquipe } from "@/lib/store";
import { DUREE_SEANCE, ETAPES, SEANCES_GE, seanceGE, type SeanceGE, type Theme } from "../donnees/seances";
import { etatSeance, useEtapesFaites, useProgression, type EtatSeance } from "../progression";
import { useOuvrirProjet } from "../projets";
import { aller } from "../navigation";
import { parler, peutParler } from "../parler";

/** Ce que l'élève fait à chaque étape (texte d'interface, pas du contenu de séance). */
const DESCRIPTION: Record<string, string> = {
    intro: "L'histoire du jour et ta mission.",
    video: "Une courte vidéo pour découvrir le sujet.",
    lecon: "Les idées importantes, avec des images et des exemples.",
    act: "Un jeu pour t'entraîner, au toucher ou à la souris.",
    quiz: "3 questions pour vérifier ce que tu as compris.",
    mission: "Le défi à réaliser en binôme.",
    bilan: "Ce que tu as appris et ton badge.",
};
/** « On reprend à la leçon », « au quiz »… */
const A_LA: Record<string, string> = { intro: "à l'intro", video: "à la vidéo", lecon: "à la leçon", act: "à l'activité", quiz: "au quiz", mission: "à la mission", bilan: "au bilan" };

export function lienSeance(n: number, etape?: string) {
    window.location.hash = `#/apprendre/${n}${etape ? `/${etape}` : ""}`;
}

export function PageApprendre({ n }: { n?: number }) {
    const equipe = useEquipe();
    const seance = seanceGE(n ?? equipe.seance);
    const etat = etatSeance(seance.n, equipe.seance);
    const debout = useDebout();
    return (
        <div className={`ge-apprendre flex h-full gap-[clamp(12px,2dvh,20px)] pb-6 ${debout ? "flex-col" : ""}`}>
            {debout ? <ParcoursBandeau choisie={seance.n} /> : <Parcours choisie={seance.n} />}
            <div className="ge-apprendre-droite flex min-h-0 min-w-0 flex-1 flex-col gap-[clamp(10px,1.8dvh,16px)]">
                <CarteSeance seance={seance} etat={etat} />
                <SeptEtapes seance={seance} etat={etat} />
                <div className={`ge-apprendre-bas grid min-h-0 flex-1 gap-[clamp(10px,1.8dvh,16px)] grid-cols-3`}>
                    <CarteProjet seance={seance} theme="jardin" />
                    <CarteProjet seance={seance} theme="poubelle" />
                    <MotARetenir seance={seance} />
                </div>
            </div>
        </div>
    );
}

// ─── Mon parcours ───────────────────────────────────────────────────────────

function Parcours({ choisie }: { choisie: number }) {
    const equipe = useEquipe();
    const { seancesFinies, badges, prochainBadge } = useProgression();
    return (
        <nav aria-label="Mon parcours" className="ge-parcours flex w-[300px] shrink-0 flex-col rounded-[28px] bg-white p-4 pb-3 shadow-[0_14px_30px_rgb(27_58_92/0.10)]">
            <div className="flex items-center justify-between px-1">
                <h2 className="m-0 flex items-center gap-2 text-[22px] font-black"><span aria-hidden="true">🗺️</span> Mon parcours</h2>
                <span className="text-sm font-black text-[#16803D]">{seancesFinies} / 12</span>
            </div>
            <div className="mx-1 mt-2.5 h-2.5 overflow-hidden rounded-full bg-[#E3EAF3]" role="progressbar" aria-valuemin={0} aria-valuemax={12} aria-valuenow={seancesFinies} aria-label="Séances finies">
                <div className="h-full rounded-full bg-[#16A34A]" style={{ width: `${(seancesFinies / 12) * 100}%` }} />
            </div>
            <ol className="ge-parcours-liste m-0 mt-2 flex min-h-0 flex-1 list-none flex-col gap-0.5 overflow-y-auto p-0.5">
                {SEANCES_GE.map((s) => {
                    const e = etatSeance(s.n, equipe.seance);
                    const on = s.n === choisie;
                    return (
                        <li key={s.n} className="flex min-h-[44px] flex-1">
                            <button
                                onClick={() => lienSeance(s.n)}
                                aria-current={on ? "true" : undefined}
                                aria-label={`Séance ${s.n}, ${s.court} : ${e === "finie" ? "finie" : e === "aujourdhui" ? "aujourd'hui" : "bientôt"}`}
                                className={`flex w-full items-center gap-3 rounded-2xl border-2 px-2 text-left transition-colors ${on ? (e === "aujourdhui" ? "border-[#F59E0B] bg-[#FFF7DB]" : "border-[#2563EB]/40 bg-[#EEF4FF]") : e === "aujourdhui" ? "border-[#F59E0B]/50 bg-[#FFF7DB]" : "border-transparent hover:bg-[#F3F6FA]"}`}
                            >
                                <Pastille etat={e} n={s.n} />
                                <span className="flex min-w-0 flex-1 flex-col leading-[1.1]">
                                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#8A9AB0]">Séance {s.n}</span>
                                    <span className={`truncate text-[16px] font-black ${e === "bientot" ? "text-[#8A9AB0]" : "text-[#1B3A5C]"}`}>{s.court}</span>
                                </span>
                                {e === "finie" && <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-black text-[#16803D]">Fini</span>}
                                {e === "aujourdhui" && <span className="rounded-full bg-[#F59E0B] px-2 py-0.5 text-[11px] font-black text-white">Aujourd'hui</span>}
                            </button>
                        </li>
                    );
                })}
            </ol>
            <div className="mt-2 flex items-center gap-3 rounded-2xl bg-[#FDF2F8] px-3 py-2.5">
                <span aria-hidden="true" className="text-2xl">🏅</span>
                <span className="flex flex-col leading-[1.15]">
                    <span className="text-[15px] font-black">{badges} badge{badges > 1 ? "s" : ""} gagné{badges > 1 ? "s" : ""}</span>
                    {prochainBadge && <span className="text-[12.5px] font-extrabold text-[#BE185D]">Prochain&nbsp;: {prochainBadge.nom} {prochainBadge.icone}</span>}
                </span>
            </div>
        </nav>
    );
}

function Pastille({ etat, n }: { etat: EtatSeance; n: number }) {
    if (etat === "finie") {
        return (
            <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-[#16803D] text-white">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L19 7" /></svg>
            </span>
        );
    }
    if (etat === "aujourdhui") return <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-[#F59E0B] text-sm font-black text-white ring-4 ring-[#FDE68A]">{n}</span>;
    return <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-[#EEF2F7] text-sm">🔒</span>;
}

// ─── La carte jaune de la séance ────────────────────────────────────────────

function CarteSeance({ seance, etat }: { seance: SeanceGE; etat: EtatSeance }) {
    const { theme } = useProgression();
    const faites = useEtapesFaites(seance.n);
    const objectifs = seance.contenu?.projets[theme].intro.objectifs ?? [];
    const prochaine = ETAPES[Math.min(faites, ETAPES.length - 1)];
    const bulle = !seance.contenu ? "Cette séance arrive bientôt !"
        : etat === "finie" ? "Bravo, séance finie ! Tu veux la revoir ?"
        : etat === "bientot" ? "Encore un peu de patience !"
        : faites === 0 ? "C'est parti pour l'intro ! Tu es prêt ?"
        : `On reprend ${A_LA[prochaine.id]}. Tu es prêt ?`;

    return (
        <section aria-label={`Séance ${seance.n}`} className="ge-carte-seance relative flex min-h-0 shrink-0 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#FFF4CC] to-[#FFE08A] px-7 py-5 shadow-[0_14px_30px_rgb(27_58_92/0.10)]">
            <span aria-hidden="true" className="absolute -right-10 -top-16 size-64 rounded-full bg-white/30" />
            <div className="relative flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#F59E0B] px-3 py-0.5 text-[13px] font-black uppercase text-white">Séance {seance.n}</span>
                    {etat === "aujourdhui" && <span className="rounded-full bg-white px-3 py-0.5 text-[13px] font-black text-[#B45309]">⭐ Aujourd'hui</span>}
                    {etat === "finie" && <span className="rounded-full bg-white px-3 py-0.5 text-[13px] font-black text-[#16803D]">✓ Finie</span>}
                    {etat === "bientot" && <span className="rounded-full bg-white px-3 py-0.5 text-[13px] font-black text-[#5B6F86]">🔒 Bientôt</span>}
                    <span className="text-[13px] font-extrabold text-[#92400E]">⏱️ {DUREE_SEANCE} min</span>
                </div>
                <h1 className="m-0 text-[clamp(22px,3.6dvh,32px)] font-black leading-tight">{seance.titre}</h1>
                {objectifs.length > 0 ? (
                    <>
                        <p className="m-0 text-[15px] font-black text-[#B45309]"><span aria-hidden="true">🎯</span> {etat === "finie" ? "Dans cette séance, tu as appris à" : etat === "bientot" ? "Dans cette séance, tu vas apprendre à" : "Aujourd'hui, tu vas apprendre à"}&nbsp;:</p>
                        <ul className="m-0 flex list-none flex-col gap-[clamp(2px,0.6dvh,8px)] p-0">
                            {objectifs.map((o) => (
                                <li key={o} className="flex items-center gap-2.5 text-[clamp(14px,1.9dvh,16px)] font-extrabold">
                                    <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-white text-[#16803D] shadow-sm">
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L19 7" /></svg>
                                    </span>
                                    {o}
                                </li>
                            ))}
                        </ul>
                    </>
                ) : (
                    <p className="m-0 text-[15px] font-extrabold text-[#92400E]">🔒 Le contenu de cette séance arrive bientôt.</p>
                )}
            </div>
            <div className="ge-carte-seance-neo @container relative flex w-[34%] max-w-[360px] shrink-0 items-end justify-end">
                <div className="absolute right-[38%] top-0 max-w-[190px] rounded-[18px] @max-[260px]:hidden rounded-br-[4px] bg-white px-3.5 py-2 text-[14px] font-black leading-snug text-[#16803D] shadow-[0_8px_18px_rgb(27_58_92/0.12)]" aria-live="polite">
                    {bulle}
                </div>
                <img src="/assets/grand-ecran/neo-lit.png" alt="Néo lit un livre" className="ge-flotte h-[clamp(110px,min(22dvh,16vw),210px)] object-contain drop-shadow-[0_12px_16px_rgb(27_58_92/0.2)]" />
            </div>
        </section>
    );
}

// ─── Les 7 étapes ───────────────────────────────────────────────────────────

function SeptEtapes({ seance, etat }: { seance: SeanceGE; etat: EtatSeance }) {
    const faitesVisite = useEtapesFaites(seance.n);
    const dispo = !!seance.contenu && etat !== "bientot";
    const faites = etat === "finie" ? 7 : dispo ? faitesVisite : 0;
    const iCourante = etat === "aujourdhui" && dispo ? Math.min(faites, 6) : -1;
    const courante = ETAPES[Math.max(0, iCourante)];

    return (
        <section aria-label="Les 7 étapes de la séance" className="ge-etapes flex shrink-0 flex-col gap-[clamp(6px,1.2dvh,12px)] rounded-[28px] bg-white px-6 py-[clamp(10px,1.8dvh,18px)] shadow-[0_14px_30px_rgb(27_58_92/0.10)]">
            <div className="flex items-center justify-between">
                <h2 className="m-0 flex items-center gap-2 text-[20px] font-black"><span aria-hidden="true">🧭</span> Les 7 étapes de la séance</h2>
                <span className="text-sm font-extrabold text-[#5B6F86]">{faites} étape{faites > 1 ? "s" : ""} sur 7 faite{faites > 1 ? "s" : ""}</span>
            </div>
            <ol className="relative m-0 grid list-none grid-cols-7 p-0">
                <span aria-hidden="true" className="absolute left-[7%] right-[7%] top-[clamp(20px,3dvh,26px)] h-1 rounded-full bg-[#E3EAF3]" />
                <span aria-hidden="true" className="absolute left-[7%] top-[clamp(20px,3dvh,26px)] h-1 rounded-full bg-[#16803D]" style={{ width: `${(Math.min(faites, 6) / 6) * 86}%` }} />
                {ETAPES.map((e, i) => {
                    const fait = i < faites, enCours = i === iCourante;
                    return (
                        <li key={e.id} className="relative flex flex-col items-center gap-1 text-center">
                            <span className={`relative grid size-[clamp(40px,6dvh,52px)] place-items-center rounded-full border-[3px] bg-white text-[clamp(18px,2.8dvh,24px)] ${fait ? "border-[#16803D] bg-[#ECFDF3]" : enCours ? "border-[#F59E0B] bg-[#FFF7DB] ring-4 ring-[#FDE68A]" : "border-[#E3EAF3]"}`}>
                                <span aria-hidden="true">{e.icone}</span>
                                {fait && (
                                    <span className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full bg-[#16803D] text-white ring-2 ring-white" aria-hidden="true">
                                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L19 7" /></svg>
                                    </span>
                                )}
                            </span>
                            <span className={`text-[15px] font-black ${fait ? "text-[#16803D]" : enCours ? "text-[#B45309]" : "text-[#5B6F86]"}`}>
                                {e.nom}
                                <span className="sr-only">{fait ? " : faite" : enCours ? " : en cours" : ""}</span>
                            </span>
                            <span className="text-xs font-bold text-[#8A9AB0]">{e.duree}</span>
                        </li>
                    );
                })}
            </ol>
            <div className="flex items-center gap-4 rounded-2xl bg-[#F3F6FA] py-2 pl-4 pr-2">
                <p className="m-0 min-w-0 flex-1 text-[15px] font-bold text-[#4A6480]">
                    {dispo ? <><b className="text-[#1B3A5C]">{etat === "finie" ? "Séance finie" : courante.nom}&nbsp;:</b> {etat === "finie" ? "tu peux revoir chaque étape quand tu veux." : DESCRIPTION[courante.id]}</>
                        : "Cette séance s'ouvrira plus tard."}
                </p>
                {!dispo ? (
                    <button disabled className="h-[52px] shrink-0 rounded-full bg-[#E3EAF3] px-6 text-[17px] font-black text-[#8A9AB0]">🔒 Bientôt disponible</button>
                ) : etat === "finie" ? (
                    <button onClick={() => lienSeance(seance.n, "intro")} className="ge-btn h-[52px] shrink-0 rounded-full bg-white px-6 text-[17px] font-black text-[#1B3A5C] shadow-[0_6px_0_#D5DEEA]">↺ Revoir la séance</button>
                ) : (
                    <button onClick={() => lienSeance(seance.n, courante.id)} className="ge-btn h-[52px] shrink-0 rounded-full bg-[#FACC15] px-6 text-[17px] font-black text-[#3A2400] shadow-[0_6px_0_#D9A400]">▶ Continuer&nbsp;: {courante.nom}</button>
                )}
            </div>
        </section>
    );
}

// ─── Projets Jardin et Poubelle ─────────────────────────────────────────────

const PROJET_STYLE: Record<Theme, { label: string; couleur: string; fond: string; icone: string }> = {
    jardin: { label: "Projet Jardin", couleur: "#16803D", fond: "#ECFDF3", icone: "🪴" },
    poubelle: { label: "Projet Poubelle", couleur: "#2563EB", fond: "#EEF4FF", icone: "🗑️" },
};

function CarteProjet({ seance, theme }: { seance: SeanceGE; theme: Theme }) {
    const st = PROJET_STYLE[theme];
    const ouvrir = useOuvrirProjet(seance, theme);
    const p = seance.contenu?.projets[theme];
    const outil = p ? (/scratch/i.test(p.mission.outil) ? "Scratch" : /kit/i.test(p.mission.outil) ? "Kit" : "App Néo") : null;
    return (
        <section aria-label={st.label} className="@container flex min-h-0 items-center gap-4 overflow-hidden rounded-[28px] border-l-[6px] bg-white px-5 py-3 shadow-[0_14px_30px_rgb(27_58_92/0.10)]" style={{ borderColor: st.couleur }}>
            <span aria-hidden="true" className="grid size-[clamp(56px,10dvh,88px)] shrink-0 @max-[250px]:hidden place-items-center rounded-3xl text-[clamp(34px,5.5dvh,48px)]" style={{ background: st.fond }}>{st.icone}</span>
            <div className="flex min-w-0 flex-col gap-1">
                <span className="text-[13px] font-black uppercase tracking-wide" style={{ color: st.couleur }}>{st.label}</span>
                <span className="line-clamp-2 text-[clamp(15px,2.3dvh,19px)] font-black leading-tight">{p?.mission.titre ?? "Bientôt"}</span>
                {outil && <span className="text-[13px] font-extrabold text-[#5B6F86]"><span aria-hidden="true">🧑‍🤝‍🧑</span> En binôme · {outil}</span>}
                {ouvrir ? (
                    <button onClick={ouvrir} className="ge-btn mt-1 h-11 self-start whitespace-nowrap rounded-full px-4 text-[15px] font-black text-white" style={{ background: st.couleur, boxShadow: "0 4px 0 rgb(0 0 0 / 0.18)" }}>
                        Ouvrir le projet →
                    </button>
                ) : (
                    <button disabled className="mt-1 h-11 self-start whitespace-nowrap rounded-full bg-[#E3EAF3] px-4 text-[15px] font-black text-[#8A9AB0]">🔒 Bientôt disponible</button>
                )}
            </div>
        </section>
    );
}

// ─── Le mot à retenir ───────────────────────────────────────────────────────

function MotARetenir({ seance }: { seance: SeanceGE }) {
    const c = seance.contenu;
    const def = c ? c.definition.charAt(0).toUpperCase() + c.definition.slice(1) + "." : "";
    return (
        <section aria-label="Le mot à retenir" className="relative flex min-h-0 flex-col gap-1 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#8B5CF6] to-[#7C3AED] px-5 py-[clamp(10px,2dvh,20px)] text-white shadow-[0_14px_30px_rgb(124_58_237/0.3)]">
            <span className="pr-12 text-[13px] font-black uppercase tracking-wide text-white/85"><span aria-hidden="true">💡</span> Le mot à retenir</span>
            {c ? (
                <>
                    <span className="pr-12 text-[clamp(22px,3.8dvh,32px)] font-black leading-tight">{c.motARetenir}</span>
                    <span className="shrink-0 text-[clamp(13.5px,1.9dvh,15px)] font-extrabold leading-snug text-white/90">{def}</span>
                    {peutParler() && (
                        <button
                            onClick={() => parler(`${c.motARetenir}. ${def}`)}
                            aria-label={`Écouter le mot « ${c.motARetenir} » et sa définition`}
                            className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-white/20 text-lg hover:bg-white/30"
                        >
                            <span aria-hidden="true">🔊</span>
                        </button>
                    )}
                    <span className="mt-auto rounded-2xl bg-white/15 px-3 py-2 text-[14px] font-extrabold leading-snug [@media(max-height:780px)]:hidden"><span aria-hidden="true">🗣️</span> Explique ce mot à ton binôme avec tes propres mots.</span>
                </>
            ) : (
                <span className="text-[15px] font-extrabold text-white/85">🔒 Il arrive avec la séance.</span>
            )}
        </section>
    );
}

/** En attendant le lecteur de séance (prochaine étape du chantier). */
export function LecteurBientot({ n, etape }: { n: number; etape: string }) {
    const e = ETAPES.find((x) => x.id === etape) ?? ETAPES[0];
    return (
        <div className="grid h-full place-items-center pb-6">
            <div className="flex flex-col items-center gap-4 rounded-[28px] bg-white px-10 py-8 text-center shadow-[0_14px_30px_rgb(27_58_92/0.10)]">
                <img src="/assets/grand-ecran/neo-question.png" alt="" className="h-40 object-contain" />
                <p className="m-0 text-2xl font-black">Séance {n} · {e.icone} {e.nom}</p>
                <p className="m-0 font-bold text-[#5B6F86]">Le lecteur de séance arrive à la prochaine étape.</p>
                <button onClick={() => aller({ page: "apprendre" })} className="ge-btn h-12 rounded-full bg-[#FACC15] px-6 font-black text-[#3A2400] shadow-[0_6px_0_#D9A400]">← Mon parcours</button>
            </div>
        </div>
    );
}

// ─── Tablette tenue debout ──────────────────────────────────────────────────

const mqDebout = typeof window !== "undefined" ? window.matchMedia("(orientation: portrait)") : null;
function useDebout(): boolean {
    return useSyncExternalStore(
        (f) => { mqDebout?.addEventListener("change", f); return () => mqDebout?.removeEventListener("change", f); },
        () => mqDebout?.matches ?? false,
    );
}

/** Mon parcours en bandeau (tablette debout) : les 12 séances sur une ligne. */
function ParcoursBandeau({ choisie }: { choisie: number }) {
    const equipe = useEquipe();
    const { seancesFinies, badges, prochainBadge } = useProgression();
    return (
        <nav aria-label="Mon parcours" className="flex shrink-0 flex-col gap-2 rounded-[28px] bg-white px-4 py-3 shadow-[0_14px_30px_rgb(27_58_92/0.10)]">
            <div className="flex items-center gap-3">
                <h2 className="m-0 flex items-center gap-2 text-[19px] font-black"><span aria-hidden="true">🗺️</span> Mon parcours</h2>
                <span className="text-sm font-black text-[#16803D]">{seancesFinies} / 12</span>
                <span className="ml-auto flex items-center gap-1.5 rounded-full bg-[#FDF2F8] px-3 py-1 text-[13px] font-black">
                    <span aria-hidden="true">🏅</span> {badges} badge{badges > 1 ? "s" : ""}
                    {prochainBadge && <span className="font-extrabold text-[#BE185D]">· prochain&nbsp;: {prochainBadge.nom}</span>}
                </span>
            </div>
            <ol className="m-0 grid list-none grid-cols-12 gap-1 p-0">
                {SEANCES_GE.map((s) => {
                    const e = etatSeance(s.n, equipe.seance);
                    const on = s.n === choisie;
                    return (
                        <li key={s.n}>
                            <button
                                onClick={() => lienSeance(s.n)}
                                aria-current={on ? "true" : undefined}
                                aria-label={`Séance ${s.n}, ${s.court} : ${e === "finie" ? "finie" : e === "aujourdhui" ? "aujourd'hui" : "bientôt"}`}
                                className={`flex min-h-[56px] w-full flex-col items-center justify-center gap-0.5 rounded-xl border-2 ${on ? "border-[#F59E0B] bg-[#FFF7DB]" : "border-transparent"}`}
                            >
                                <Pastille etat={e} n={s.n} />
                                <span className={`w-full truncate text-center text-[10.5px] font-black ${e === "bientot" ? "text-[#8A9AB0]" : "text-[#1B3A5C]"}`}>{s.court}</span>
                            </button>
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
