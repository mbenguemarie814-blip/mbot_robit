// ─── Espace enseignant : tableau de bord (grand écran) ─────────────────────
// Choix de la classe, 4 chiffres clés, progression des équipes (une case par
// séance), validation des missions, séance du jour, « À regarder », codes de
// connexion à imprimer et export CSV. Données d'exemple (voir ecole.ts).

import { useState } from "react";
import { setEquipe } from "@/lib/store";
import { SEANCES_GE, seanceGE } from "../donnees/seances";
import { Decor } from "../Decor";
import {
    IMAGES_CODE, basculerValidation, debloquerSuivante, deconnecter, useClasses, useSession, useValidees, vueEleve,
    type ClasseEcole, type ClasseId, type EquipeEcole,
} from "./ecole";

const SEANCES_ECRITES = SEANCES_GE.filter((s) => s.contenu).map((s) => s.n);
const PROJET_COURT: Record<ClasseEcole["projet"], string> = { "les-deux": "🌱🗑️ Les deux projets", poubelle: "🗑️ Poubelle intelligente", jardin: "🌱 Jardin intelligent" };

const enRetard = (cl: ClasseEcole, e: EquipeEcole) => e.finies + 1 < cl.seance;

/** Titre de la séance du jour pour la classe (mission du projet, ou titre de la séance). */
function titreSeance(cl: ClasseEcole, n: number): string {
    const s = seanceGE(n);
    if (!s.contenu) return s.titre;
    return cl.projet === "les-deux" ? s.contenu.titre : s.contenu.projets[cl.projet].mission.titre;
}

export function EspaceEnseignant() {
    const session = useSession();
    const classes = useClasses();
    const validees = useValidees();
    const [classeId, setClasseId] = useState<ClasseId>("CM1");
    const [bientot, setBientot] = useState<string | null>(null);
    const [codes, setCodes] = useState(false);
    const [menu, setMenu] = useState(false);
    const cl = classes.find((c) => c.id === classeId)!;
    const nom = session?.role === "enseignant" ? session.nom : "Enseignant";
    const initiales = nom.split(/\s+/).map((m) => m[0]).join("").slice(0, 2).toUpperCase();

    return (
        <div className="ge-root ge-enseignant relative flex h-dvh flex-col overflow-hidden">
            <Decor />
            <header className="relative z-20 flex h-[76px] shrink-0 items-center gap-4 px-6 lg:px-10">
                <div className="flex items-center gap-2.5">
                    <img src="/assets/grand-ecran/neo-tete.png" alt="" className="size-[50px] rounded-full bg-white object-contain p-1 shadow-[0_6px_14px_rgb(27_58_92/0.1)]" />
                    <span className="flex flex-col leading-tight max-xl:hidden">
                        <span className="text-[12.5px] font-extrabold text-[#4A6480]">Les Aventures de Néo</span>
                        <span className="text-[20px] font-black text-[#C2410C]">Espace enseignant</span>
                    </span>
                </div>
                <nav aria-label="Menu enseignant" className="mx-auto flex items-center gap-1 rounded-full bg-white p-1.5 shadow-[0_8px_20px_rgb(27_58_92/0.08)]">
                    {[["📊", "Tableau de bord"], ["👥", "Classes et élèves"], ["✏️", "Studio"], ["📝", "Évaluations"]].map(([i, t], k) => (
                        <button
                            key={t}
                            aria-current={k === 0 ? "page" : undefined}
                            onClick={() => setBientot(k === 0 ? null : t)}
                            className={`flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[15px] font-black max-xl:px-3 max-xl:text-[14px] ${k === 0 ? "bg-[#F97316] text-white" : "text-[#1B3A5C] hover:bg-[#F3F6FA]"}`}
                        >
                            <span aria-hidden="true">{i}</span> <span className={k ? "max-lg:hidden" : ""}>{t}</span>
                        </button>
                    ))}
                </nav>
                <button onClick={() => vueEleve(true)} className="h-11 whitespace-nowrap rounded-full bg-white px-4 text-[15px] font-black text-[#16803D] shadow-[0_8px_20px_rgb(27_58_92/0.08)]">
                    <span aria-hidden="true">👀</span> Vue élève
                </button>
                <div className="relative">
                    <button onClick={() => setMenu(!menu)} aria-expanded={menu} className="flex h-11 items-center gap-2 rounded-full bg-white pl-1.5 pr-4 text-[15px] font-black shadow-[0_8px_20px_rgb(27_58_92/0.08)]">
                        <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-[#F97316] text-[13px] text-white">{initiales}</span>
                        <span className="max-xl:hidden">{nom}</span>
                    </button>
                    {menu && (
                        <div className="absolute right-0 top-[52px] w-[220px] rounded-2xl bg-white p-2 shadow-[0_14px_30px_rgb(27_58_92/0.18)]">
                            <button onClick={deconnecter} className="flex h-11 w-full items-center gap-2 rounded-xl px-3 text-left text-[15px] font-black text-[#C62828] hover:bg-[#FFF1F1]">
                                <span aria-hidden="true">↩</span> Se déconnecter
                            </button>
                        </div>
                    )}
                </div>
            </header>

            <main className="relative z-10 flex min-h-0 flex-1 flex-col gap-[clamp(10px,1.8dvh,18px)] px-6 pb-[clamp(14px,2.4dvh,26px)] lg:px-10">
                {bientot && (
                    <p role="status" className="m-0 flex items-center justify-between rounded-2xl bg-[#EEF4FF] px-4 py-2 text-[15px] font-extrabold text-[#1E4FB8]">
                        <span><span aria-hidden="true">🔒</span> « {bientot} » arrive bientôt.</span>
                        <button onClick={() => setBientot(null)} aria-label="Fermer" className="grid size-9 place-items-center rounded-full hover:bg-white">✕</button>
                    </p>
                )}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <h1 className="m-0 text-[clamp(24px,3.6dvh,30px)] font-black"><span aria-hidden="true">📊</span> Tableau de bord</h1>
                    <div role="group" aria-label="Classe" className="flex items-center gap-1 rounded-full bg-white p-1.5 shadow-[0_6px_14px_rgb(27_58_92/0.08)]">
                        {classes.map((c) => (
                            <button key={c.id} onClick={() => setClasseId(c.id)} aria-pressed={c.id === classeId} className={`h-10 rounded-full px-5 text-[15.5px] font-black ${c.id === classeId ? "bg-[#1B3A5C] text-white" : "text-[#4A6480] hover:bg-[#F3F6FA]"}`}>{c.id}</button>
                        ))}
                    </div>
                    <span className="text-[15px] font-extrabold text-[#4A6480] max-xl:text-[14px]"><span className="max-[1400px]:hidden">{PROJET_COURT[cl.projet]} · </span>{cl.equipes.length} équipes · {cl.equipes.length * 2} élèves</span>
                    <div className="ml-auto flex gap-2">
                        <button onClick={() => setCodes(true)} className="h-11 whitespace-nowrap rounded-full bg-white px-4 text-[15px] font-black shadow-[0_6px_14px_rgb(27_58_92/0.08)]"><span aria-hidden="true">🖨️</span> Codes<span className="max-xl:hidden"> de connexion</span></button>
                        <button onClick={() => exporterCSV(cl, validees)} className="h-11 whitespace-nowrap rounded-full bg-white px-4 text-[15px] font-black shadow-[0_6px_14px_rgb(27_58_92/0.08)]"><span aria-hidden="true">⬇️</span> Exporter<span className="max-xl:hidden"> (CSV)</span></button>
                    </div>
                </div>

                <Chiffres cl={cl} validees={validees} />

                <div className="flex min-h-0 flex-1 gap-[clamp(12px,1.4vw,20px)] max-lg:flex-col">
                    <Progression cl={cl} validees={validees} />
                    <div className="flex w-[clamp(250px,25vw,360px)] shrink-0 flex-col gap-[clamp(10px,1.6dvh,16px)] max-lg:w-auto max-lg:flex-row">
                        <SeanceDuJour cl={cl} />
                        <ARegarder cl={cl} validees={validees} />
                    </div>
                </div>
            </main>
            {codes && <FicheCodes cl={cl} onFermer={() => setCodes(false)} />}
        </div>
    );
}

// ─── Les 4 chiffres clés ────────────────────────────────────────────────────

function Chiffres({ cl, validees }: { cl: ClasseEcole; validees: string[] }) {
    const n = cl.equipes.length;
    const quiz = Math.round(cl.equipes.reduce((s, e) => s + e.quiz, 0) / n);
    const val = cl.equipes.filter((e) => validees.includes(`${e.id}:${cl.seance}`)).length;
    const cartes = [
        { icone: "👥", fond: "#E6EEFF", titre: "Équipes", valeur: `${cl.equipes.filter((e) => e.connectee).length} / ${n}`, detail: "connectées cette semaine" },
        { icone: "📚", fond: "#FFF3CF", titre: "Séance en cours", valeur: `S${cl.seance}`, detail: titreSeance(cl, cl.seance) },
        { icone: "❓", fond: "#E3F9EA", titre: "Quiz réussis", valeur: `${quiz} %`, detail: "moyenne de la classe" },
        { icone: "🚀", fond: "#FFEEDF", titre: "Missions validées", valeur: `${val} / ${n}`, detail: `séance ${cl.seance}` },
    ];
    return (
        <ul className="m-0 grid shrink-0 list-none grid-cols-4 gap-[clamp(10px,1.4vw,20px)] p-0">
            {cartes.map((c) => (
                <li key={c.titre} className="flex items-center gap-4 rounded-[24px] bg-white px-5 max-lg:px-3.5 py-[clamp(10px,1.6dvh,16px)] shadow-[0_10px_24px_rgb(27_58_92/0.07)]">
                    <span aria-hidden="true" className="grid size-[clamp(44px,6.4dvh,54px)] shrink-0 max-lg:hidden place-items-center rounded-2xl text-[clamp(22px,3.4dvh,28px)]" style={{ background: c.fond }}>{c.icone}</span>
                    <span className="flex min-w-0 flex-col">
                        <span className="text-[14px] font-extrabold text-[#4A6480]">{c.titre}</span>
                        <span className="text-[clamp(22px,3.4dvh,28px)] font-black leading-tight">{c.valeur}</span>
                        <span className="truncate text-[13px] font-bold text-[#7A8BA0]">{c.detail}</span>
                    </span>
                </li>
            ))}
        </ul>
    );
}

// ─── Progression des équipes ────────────────────────────────────────────────

function Progression({ cl, validees }: { cl: ClasseEcole; validees: string[] }) {
    return (
        <section aria-labelledby="ge-prog" className="flex min-h-0 min-w-0 flex-1 flex-col rounded-[28px] bg-white px-[clamp(14px,1.6vw,24px)] py-[clamp(12px,2dvh,20px)] shadow-[0_10px_24px_rgb(27_58_92/0.07)]">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 id="ge-prog" className="m-0 flex items-center gap-2.5 text-[clamp(18px,2.6dvh,21px)] font-black">
                    Progression des équipes
                    <span className="rounded-full bg-[#FFF8E6] px-2.5 py-0.5 text-[12.5px] font-extrabold text-[#7A4A00]"><span aria-hidden="true">🧪</span> Données d'exemple</span>
                </h2>
                <p className="m-0 flex gap-3 text-[13px] font-extrabold text-[#4A6480]">
                    <span><span aria-hidden="true" className="mr-1 inline-block size-3 rounded bg-[#16803D] align-[-1px]" />Finie</span>
                    <span><span aria-hidden="true" className="mr-1 inline-block size-3 rounded bg-[#FACC15] align-[-1px]" />En cours</span>
                    <span><span aria-hidden="true" className="mr-1 inline-block size-3 rounded bg-[#E8EDF4] align-[-1px]" />Pas commencée</span>
                </p>
            </div>
            <div className="min-h-0 flex-1 overflow-auto">
                <table className="w-full border-separate border-spacing-x-1.5 border-spacing-y-[clamp(2px,0.6dvh,6px)] text-left">
                    <thead>
                        <tr className="text-[12.5px] font-black uppercase text-[#8A9AB0]">
                            <th scope="col" className="font-black">Équipe</th>
                            {SEANCES_ECRITES.map((n) => <th key={n} scope="col" className="text-center font-black">S{n}</th>)}
                            <th scope="col" className="text-center font-black">Quiz</th>
                            <th scope="col" className="whitespace-nowrap text-center font-black">Mission S{cl.seance}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {cl.equipes.map((e) => {
                            const retard = enRetard(cl, e);
                            const ok = validees.includes(`${e.id}:${cl.seance}`);
                            return (
                                <tr key={e.id} className={retard ? "bg-[#FFF2E5]" : ""}>
                                    <th scope="row" className="rounded-l-xl py-0.5 pl-1.5 font-normal">
                                        <span className="flex items-center gap-2.5">
                                            <span aria-hidden="true" className="grid size-[clamp(30px,4.6dvh,40px)] shrink-0 place-items-center rounded-full border-2 bg-white text-[clamp(16px,2.4dvh,20px)]" style={{ borderColor: e.couleur }}>{e.animal}</span>
                                            <span className="flex flex-col leading-tight">
                                                <span className="whitespace-nowrap text-[15px] font-black">{e.nom}{retard && <span className="ml-1.5 text-[12px] font-extrabold text-[#C2410C]"><span aria-hidden="true">⏳</span> <span className="max-xl:sr-only">en retard</span></span>}</span>
                                                <span className="whitespace-nowrap text-[12.5px] font-bold text-[#7A8BA0]">{e.eleve1} & {e.eleve2}</span>
                                            </span>
                                        </span>
                                    </th>
                                    {SEANCES_ECRITES.map((n) => {
                                        const etat = n <= e.finies ? "finie" : n === e.finies + 1 && n <= cl.seance ? "cours" : "non";
                                        return (
                                            <td key={n} className="px-0">
                                                <span className={`grid h-[clamp(24px,3.8dvh,32px)] min-w-10 place-items-center rounded-lg max-xl:min-w-7 text-[14px] font-black ${etat === "finie" ? "bg-[#16803D] text-white" : etat === "cours" ? "bg-[#FACC15] text-[#5A3E00]" : "bg-[#E8EDF4]"}`}>
                                                    <span aria-hidden="true">{etat === "finie" ? "✓" : etat === "cours" ? "…" : ""}</span>
                                                    <span className="sr-only">{etat === "finie" ? "finie" : etat === "cours" ? "en cours" : "pas commencée"}</span>
                                                </span>
                                            </td>
                                        );
                                    })}
                                    <td className={`whitespace-nowrap text-center text-[15px] font-black ${e.quiz >= 70 ? "text-[#16803D]" : "text-[#C2410C]"}`}>{e.quiz} %</td>
                                    <td className="rounded-r-xl pr-1.5 text-center">
                                        {retard ? (
                                            <span className="inline-grid h-[clamp(32px,4.6dvh,40px)] w-[110px] place-items-center rounded-full bg-[#EEF2F7] max-xl:w-[88px] text-[14px] font-black text-[#7A8BA0]">En cours</span>
                                        ) : (
                                            <button
                                                onClick={() => basculerValidation(e.id, cl.seance)}
                                                aria-label={ok ? `Mission de ${e.nom} validée (toucher pour annuler)` : `Valider la mission de ${e.nom}`}
                                                className={`h-[clamp(36px,4.8dvh,44px)] w-[110px] rounded-full max-xl:w-[88px] text-[14px] font-black ${ok ? "bg-[#E7F9EE] text-[#16803D]" : "bg-[#F97316] text-white hover:bg-[#EA580C]"}`}
                                            >
                                                {ok ? "✓ Validée" : "Valider"}
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

// ─── Séance du jour ─────────────────────────────────────────────────────────

function SeanceDuJour({ cl }: { cl: ClasseEcole }) {
    const [msg, setMsg] = useState<string | null>(null);
    const suivante = cl.seance + 1;
    const projeter = () => {
        // Vue élève sur la séance du jour, au bon projet
        setEquipe({ seance: cl.seance, projet: cl.projet === "les-deux" ? "jardin" : cl.projet, classe: cl.id });
        vueEleve(true);
        window.location.hash = `#/apprendre/${cl.seance}/intro`;
    };
    return (
        <section aria-labelledby="ge-jour" className="flex shrink-0 flex-col gap-2 rounded-[28px] bg-gradient-to-br from-[#FB923C] to-[#F97316] p-[clamp(14px,2dvh,20px)] text-white shadow-[0_14px_28px_rgb(249_115_22/0.3)] max-lg:flex-1">
            <p className="m-0 text-[12.5px] font-black uppercase text-white/85">Séance du jour</p>
            <h2 id="ge-jour" className="m-0 text-[clamp(18px,2.8dvh,23px)] font-black leading-tight">Séance {cl.seance} · {titreSeance(cl, cl.seance)}</h2>
            <p className="m-0 text-[14px] font-extrabold text-white/90">{PROJET_COURT[cl.projet]} · 50 min · 7 étapes</p>
            <button onClick={projeter} disabled={!seanceGE(cl.seance).contenu} className="mt-1 h-[46px] rounded-full bg-white text-[16px] font-black text-[#C2410C] disabled:opacity-60">
                <span aria-hidden="true">▶</span> Projeter au tableau
            </button>
            <button
                onClick={() => { debloquerSuivante(cl.id); setMsg(`Séance ${suivante} débloquée pour la classe ${cl.id}.`); }}
                disabled={suivante > 12}
                className="h-[46px] rounded-full border-2 border-white/80 text-[15.5px] font-black text-white hover:bg-white/10 disabled:opacity-50"
            >
                <span aria-hidden="true">🔓</span> Débloquer la séance {Math.min(suivante, 12)}
            </button>
            <p role="status" className="m-0 text-[13.5px] font-extrabold text-white">{msg}</p>
        </section>
    );
}

// ─── À regarder ─────────────────────────────────────────────────────────────

function ARegarder({ cl, validees }: { cl: ClasseEcole; validees: string[] }) {
    const retard = cl.equipes.filter((e) => enRetard(cl, e)).length;
    const aValider = cl.equipes.filter((e) => !enRetard(cl, e) && !validees.includes(`${e.id}:${cl.seance}`)).length;
    const contenu = seanceGE(cl.seance).contenu;
    const question = contenu?.projets[cl.projet === "les-deux" ? "jardin" : cl.projet].quiz.at(-1)?.question;
    const lignes = [
        retard > 0 && { icone: "⏳", fond: "#FFF2E5", texte: `${retard} équipe${retard > 1 ? "s ont" : " a"} une séance de retard (ligne orange).` },
        aValider > 0 && { icone: "🚀", fond: "#EEF4FF", texte: `${aValider} mission${aValider > 1 ? "s" : ""} à valider pour la séance ${cl.seance}.` },
        question && { icone: "❓", fond: "#EFFCF3", texte: `Question la plus ratée : « ${question} » — à revoir ensemble.` },
    ].filter(Boolean) as { icone: string; fond: string; texte: string }[];
    return (
        <section aria-labelledby="ge-regarder" className="flex min-h-0 flex-1 flex-col gap-2 overflow-auto rounded-[28px] bg-white p-[clamp(14px,2dvh,20px)] shadow-[0_10px_24px_rgb(27_58_92/0.07)]">
            <h2 id="ge-regarder" className="m-0 text-[clamp(17px,2.5dvh,20px)] font-black"><span aria-hidden="true">🔔</span> À regarder</h2>
            {lignes.length === 0 && <p className="m-0 text-[15px] font-bold text-[#4A6480]">Rien à signaler : tout le monde avance ! 🎉</p>}
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {lignes.map((l) => (
                    <li key={l.icone} className="flex items-start gap-3 rounded-2xl px-3.5 py-2.5 text-[14.5px] font-extrabold" style={{ background: l.fond }}>
                        <span aria-hidden="true" className="text-xl">{l.icone}</span> {l.texte}
                    </li>
                ))}
            </ul>
        </section>
    );
}

// ─── Codes de connexion (à imprimer) et export CSV ──────────────────────────

const imageDe = (id: string) => IMAGES_CODE.find((i) => i.id === id)!;

function FicheCodes({ cl, onFermer }: { cl: ClasseEcole; onFermer: () => void }) {
    return (
        <div role="dialog" aria-modal="true" aria-labelledby="ge-codes" className="ge-impression fixed inset-0 z-50 grid place-items-center bg-[#1B3A5C]/40 p-6">
            <div className="flex max-h-full w-full max-w-[1100px] flex-col gap-4 overflow-auto rounded-[28px] bg-white p-6 shadow-2xl">
                <div className="flex items-center gap-3">
                    <h2 id="ge-codes" className="m-0 flex-1 text-[24px] font-black">Codes de connexion · Classe {cl.id}</h2>
                    <button onClick={() => window.print()} className="ge-pas-imprimer h-11 rounded-full bg-[#F97316] px-5 text-[15px] font-black text-white"><span aria-hidden="true">🖨️</span> Imprimer</button>
                    <button onClick={onFermer} autoFocus className="ge-pas-imprimer h-11 rounded-full bg-[#EEF2F7] px-5 text-[15px] font-black">Fermer</button>
                </div>
                <p className="m-0 text-[15px] font-bold text-[#4A6480]">Découpez une étiquette par équipe. Pour entrer : choisir sa classe, son équipe, puis toucher les 3 images dans l'ordre.</p>
                <ul className="m-0 grid list-none grid-cols-4 gap-3 p-0 max-lg:grid-cols-2">
                    {cl.equipes.map((e) => (
                        <li key={e.id} className="flex flex-col items-center gap-1.5 rounded-2xl border-2 border-dashed border-[#CBD5E1] p-3 text-center">
                            <span aria-hidden="true" className="text-[34px] leading-none">{e.animal}</span>
                            <span className="text-[16px] font-black">{e.nom}</span>
                            <span className="text-[13px] font-bold text-[#4A6480]">{e.eleve1} & {e.eleve2}</span>
                            <span className="mt-1 flex gap-1.5" aria-label={`Code : ${e.code.map((c) => imageDe(c).nom).join(", ")}`}>
                                {e.code.map((c, i) => (
                                    <span key={i} className="flex flex-col items-center">
                                        <span aria-hidden="true" className="grid size-11 place-items-center rounded-xl border-2 border-[#2563EB] text-[24px]">{imageDe(c).icone}</span>
                                        <span aria-hidden="true" className="text-[11px] font-bold text-[#4A6480]">{i + 1}. {imageDe(c).nom}</span>
                                    </span>
                                ))}
                            </span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

function exporterCSV(cl: ClasseEcole, validees: string[]) {
    const entete = ["Équipe", "Élève 1", "Élève 2", "Projet", "Séances finies", "Quiz (%)", `Mission S${cl.seance}`];
    const lignes = cl.equipes.map((e) => [
        e.nom, e.eleve1, e.eleve2, e.projet === "jardin" ? "Jardin" : "Poubelle", String(e.finies), String(e.quiz),
        enRetard(cl, e) ? "En cours" : validees.includes(`${e.id}:${cl.seance}`) ? "Validée" : "À valider",
    ]);
    const csv = [entete, ...lignes].map((l) => l.map((x) => `"${x.replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `neo-classe-${cl.id}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
