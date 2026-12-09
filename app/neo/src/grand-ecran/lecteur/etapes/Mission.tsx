// ─── Étape 6 : Mission ──────────────────────────────────────────────────────
// 3 étapes à cocher en binôme, la carte de l'outil et son bouton :
//   - outil Scratch → « Ouvrir dans Scratch » (page Coder, règles de projets.ts) ;
//   - autre outil (carte, schéma…) → « Bientôt disponible ».
// Les cases cochées sont retenues pendant la visite (on revient de Coder
// sans les perdre).

import { useState } from "react";
import { seanceGE } from "../../donnees/seances";
import { useOuvrirProjet } from "../../projets";
import type { EtapeProps } from "../Lecteur";

const cle = (n: number, theme: string) => `neo:ge-mission:${n}-${theme}`;

function lire(n: number, theme: string): boolean[] {
    try { return JSON.parse(sessionStorage.getItem(cle(n, theme)) ?? "[]"); } catch { return []; }
}

export function Mission({ seance, projet, theme }: EtapeProps) {
    const m = projet.mission;
    const [faites, setFaites] = useState<boolean[]>(() => lire(seance.numero, theme));
    const ouvrir = useOuvrirProjet(seanceGE(seance.numero), theme);
    const scratch = /scratch/i.test(m.outil);
    const nb = m.etapes.filter((_, i) => faites[i]).length;
    const tout = nb === m.etapes.length;

    const cocher = (i: number) => {
        const n = [...faites];
        n[i] = !n[i];
        setFaites(n);
        try { sessionStorage.setItem(cle(seance.numero, theme), JSON.stringify(n)); } catch { /* rien */ }
    };

    return (
        <div className="@container flex min-h-0 flex-1">
            <div className="flex min-h-0 flex-1 gap-5 @max-[640px]:flex-col @max-[640px]:gap-3">
                <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                    <p className="m-0 text-[15px] font-extrabold text-[#B45309]"><span aria-hidden="true">🧑‍🤝‍🧑</span> En binôme · coche chaque étape quand c'est fait</p>
                    <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                        {m.etapes.map((e, i) => (
                            <li key={e}>
                                <label className={`flex min-h-[clamp(54px,7.6dvh,76px)] cursor-pointer items-center gap-4 rounded-[20px] border-[3px] px-4 py-2 transition-colors ${faites[i] ? "border-[#16A34A] bg-[#E7F9EE]" : "border-[#E2E9F2] bg-white hover:border-[#C4B5FD]"}`}>
                                    <input type="checkbox" checked={!!faites[i]} onChange={() => cocher(i)} className="peer sr-only" />
                                    <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-xl border-[3px] text-lg font-black peer-focus-visible:ring-4 peer-focus-visible:ring-[#2563EB]/40 ${faites[i] ? "border-[#16A34A] bg-[#16A34A] text-white" : "border-[#CBD5E1] bg-white"}`}>
                                        {faites[i] ? "✓" : ""}
                                    </span>
                                    <span className="flex flex-col">
                                        <span className="text-[12.5px] font-black uppercase text-[#8A9AB0]">Étape {i + 1}</span>
                                        <span className={`text-[clamp(16px,2.2dvh,18px)] font-extrabold ${faites[i] ? "text-[#14632F]" : ""}`}>{e}</span>
                                    </span>
                                </label>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="flex w-[clamp(240px,34%,320px)] shrink-0 flex-col gap-3 @max-[640px]:w-auto @max-[640px]:flex-row @max-[640px]:items-stretch">
                    <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-[26px] bg-gradient-to-b from-[#F4EEFF] to-[#E2D5FF] p-5 text-center @max-[640px]:flex-row @max-[640px]:justify-start @max-[640px]:p-3.5 @max-[640px]:text-left">
                        <span aria-hidden="true" className="text-[clamp(44px,8dvh,64px)] leading-none @max-[640px]:text-4xl">{m.icone}</span>
                        <span className="flex flex-col gap-1">
                            <span className="text-[15.5px] font-black text-[#5B21B6]">{m.outil}</span>
                            <span aria-live="polite" className={`text-[14px] font-extrabold ${tout ? "text-[#14632F]" : "text-[#6D28D9]"}`}>{tout ? "🎉 Mission accomplie ! Montrez votre travail, puis passez au bilan." : `${nb} / ${m.etapes.length} étapes faites`}</span>
                        </span>
                    </div>
                    {scratch && ouvrir ? (
                        <button onClick={ouvrir} className="ge-btn h-[56px] shrink-0 rounded-full bg-[#7C3AED] px-6 text-[17px] font-black text-white shadow-[0_6px_0_#5B21B6] @max-[640px]:self-center">
                            {m.bouton} <span aria-hidden="true">→</span>
                        </button>
                    ) : (
                        <button disabled className="h-[56px] shrink-0 rounded-full bg-[#EEF2F7] px-6 text-[16px] font-black text-[#7A8BA0] @max-[640px]:self-center">
                            <span aria-hidden="true">🔒</span> {m.bouton} · bientôt
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
