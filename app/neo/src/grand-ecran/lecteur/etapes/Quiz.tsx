// ─── Étape 5 : Quiz ─────────────────────────────────────────────────────────
// Les questions du JSON, une à la fois, avec 3 choix. La correction et
// l'explication s'affichent tout de suite ; puis « Question suivante »,
// et à la fin le score et « Recommencer le quiz ».

import { useEffect, useRef, useState, type RefObject } from "react";
import type { EtapeProps } from "../Lecteur";

const LETTRES = ["A", "B", "C", "D"];

export function Quiz({ projet }: EtapeProps) {
    const questions = projet.quiz;
    const [q, setQ] = useState(0);
    const [reponses, setReponses] = useState<number[]>([]); // choix fait à chaque question
    const fini = q >= questions.length;
    const titre = useRef<HTMLHeadingElement>(null);
    const premier = useRef(true);

    // À chaque nouvelle question, le focus va sur la question (clavier, lecteur d'écran)
    useEffect(() => {
        if (premier.current) { premier.current = false; return; }
        titre.current?.focus();
    }, [q]);

    const bonnes = reponses.filter((r, i) => r === questions[i].bonneReponse).length;
    const recommencer = () => { setQ(0); setReponses([]); };

    return (
        <div className="@container flex min-h-0 flex-1 flex-col gap-[clamp(10px,1.8dvh,16px)]">
            <div className="flex shrink-0 items-center gap-2" aria-hidden="true">
                {questions.map((_, i) => {
                    const r = reponses[i];
                    const couleur = r === undefined ? (i === q ? "bg-[#F59E0B]" : "bg-[#E2E9F2]") : r === questions[i].bonneReponse ? "bg-[#16A34A]" : "bg-[#F97316]";
                    return <span key={i} className={`h-2.5 rounded-full transition-all ${couleur} ${i === q ? "w-8" : "w-2.5"}`} />;
                })}
                <span className="ml-2 text-[14px] font-extrabold text-[#5B6F86]">
                    {fini ? "Quiz terminé" : `Question ${q + 1} sur ${questions.length}`}
                </span>
            </div>

            {fini ? (
                <Resultat bonnes={bonnes} total={questions.length} onRecommencer={recommencer} titre={titre} />
            ) : (
                <Question
                    key={q}
                    q={questions[q]}
                    numero={q + 1}
                    total={questions.length}
                    choix={reponses[q]}
                    titre={titre}
                    onChoisir={(c) => setReponses((r) => { const n = [...r]; n[q] = c; return n; })}
                    onSuivante={() => setQ(q + 1)}
                    derniere={q === questions.length - 1}
                />
            )}
        </div>
    );
}

type QuestionDef = EtapeProps["projet"]["quiz"][number];

function Question({ q, numero, total, choix, titre, onChoisir, onSuivante, derniere }: {
    q: QuestionDef; numero: number; total: number; choix: number | undefined;
    titre: RefObject<HTMLHeadingElement | null>;
    onChoisir: (c: number) => void; onSuivante: () => void; derniere: boolean;
}) {
    const repondu = choix !== undefined;
    const juste = choix === q.bonneReponse;
    return (
        <>
            <h2 ref={titre} tabIndex={-1} className="m-0 text-[clamp(20px,3dvh,26px)] font-black leading-tight outline-none">
                <span className="sr-only">Question {numero} sur {total} : </span>{q.question}
            </h2>
            <ul className="m-0 grid shrink-0 list-none grid-cols-3 gap-3.5 p-0 @max-[620px]:grid-cols-1 @max-[620px]:gap-2.5">
                {q.choix.map((c, i) => {
                    const bon = i === q.bonneReponse;
                    const etat = !repondu ? "neutre" : bon ? "bon" : i === choix ? "faux" : "autre";
                    const styles = {
                        neutre: "border-[#E2E9F2] bg-white hover:border-[#F59E0B] hover:bg-[#FFFBEF]",
                        bon: "border-[#16A34A] bg-[#E7F9EE]",
                        faux: "border-[#F97316] bg-[#FFF1E0]",
                        autre: "border-[#E2E9F2] bg-white opacity-60",
                    }[etat];
                    const pastille = { neutre: "bg-[#EEF2F7] text-[#4A6480]", bon: "bg-[#16A34A] text-white", faux: "bg-[#F97316] text-white", autre: "bg-[#EEF2F7] text-[#8A9AB0]" }[etat];
                    return (
                        <li key={c}>
                            <button
                                onClick={() => onChoisir(i)}
                                disabled={repondu}
                                aria-pressed={i === choix}
                                className={`ge-btn flex min-h-[clamp(60px,10dvh,86px)] w-full items-center @max-[620px]:min-h-[54px] gap-3 rounded-[20px] border-[3px] px-4 text-left text-[clamp(16px,2.2dvh,19px)] font-extrabold disabled:cursor-default ${styles}`}
                            >
                                <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-full text-[15px] font-black ${pastille}`}>
                                    {etat === "bon" ? "✓" : etat === "faux" ? "✗" : LETTRES[i]}
                                </span>
                                <span className="min-w-0 flex-1">{c}</span>
                                {etat === "bon" && <span className="sr-only"> (bonne réponse)</span>}
                                {etat === "faux" && <span className="sr-only"> (ta réponse, pas la bonne)</span>}
                            </button>
                        </li>
                    );
                })}
            </ul>
            <div aria-live="polite" className="flex shrink-0 flex-col gap-3">
                {repondu && (
                    <div className={`flex items-start gap-3 rounded-[20px] px-5 py-3.5 ${juste ? "bg-[#E7F9EE]" : "bg-[#FFF4E5]"}`}>
                        <span aria-hidden="true" className="text-3xl leading-none">{juste ? "🎉" : "💡"}</span>
                        <p className="m-0 flex flex-col gap-0.5">
                            <span className={`text-[17px] font-black ${juste ? "text-[#14632F]" : "text-[#9A4A00]"}`}>
                                {juste ? "Bravo, c'est juste !" : `Pas tout à fait… La bonne réponse est « ${q.choix[q.bonneReponse]} ».`}
                            </span>
                            <span className="text-[15.5px] font-bold leading-snug text-[#2B4A6B]">{q.explication}</span>
                        </p>
                    </div>
                )}
            </div>
            {repondu && (
                <button onClick={onSuivante} className="ge-btn h-[52px] shrink-0 self-start rounded-full bg-[#2563EB] px-6 text-[16px] font-black text-white shadow-[0_5px_0_#1D4ED8]">
                    {derniere ? "Voir mon résultat" : "Question suivante"} <span aria-hidden="true">→</span>
                </button>
            )}
        </>
    );
}

function Resultat({ bonnes, total, onRecommencer, titre }: {
    bonnes: number; total: number; onRecommencer: () => void;
    titre: RefObject<HTMLHeadingElement | null>;
}) {
    const message = bonnes === total ? "Tout juste ! En route pour la mission."
        : bonnes >= total - 1 ? "Très bien ! Relis l'explication de la question ratée."
        : "Ce n'est pas grave : relis la leçon, puis recommence le quiz.";
    return (
        <div className="flex flex-1 flex-col items-start gap-4">
            <div className="flex items-center gap-5 rounded-[26px] bg-[#FFF8DD] px-6 py-5">
                <span aria-hidden="true" className="text-[clamp(44px,7dvh,64px)] leading-none">{bonnes === total ? "🏆" : bonnes >= total - 1 ? "⭐" : "💪"}</span>
                <span className="flex flex-col gap-1">
                    <h2 ref={titre} tabIndex={-1} className="m-0 text-[clamp(22px,3.2dvh,28px)] font-black outline-none">
                        {bonnes} bonne{bonnes > 1 ? "s" : ""} réponse{bonnes > 1 ? "s" : ""} sur {total}
                    </h2>
                    <span className="text-[16px] font-bold text-[#3D5A78]">{message}</span>
                </span>
            </div>
            <button onClick={onRecommencer} className="ge-btn h-[52px] rounded-full bg-[#EEF4FF] px-6 text-[16px] font-black text-[#1E4FB8]">
                ↺ Recommencer le quiz
            </button>
        </div>
    );
}
