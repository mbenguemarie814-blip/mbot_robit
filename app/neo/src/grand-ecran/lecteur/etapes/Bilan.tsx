// ─── Étape 7 : Bilan ────────────────────────────────────────────────────────
// « Aujourd'hui, j'ai appris que » (3 points), le badge gagné,
// « Comment ça s'est passé ? » (😀 / 🙂 / 😕) et la prochaine séance.

import { useState } from "react";
import type { EtapeProps } from "../Lecteur";

const HUMEURS = [
    { id: "facile", icone: "😀", nom: "Super facile", reponse: "Super ! Aide ton binôme ou un autre groupe s'il en a besoin." },
    { id: "ca-va", icone: "🙂", nom: "Ça va", reponse: "Bien joué ! Tu peux revoir la leçon quand tu veux." },
    { id: "difficile", icone: "😕", nom: "Difficile", reponse: "Merci de le dire. Parles-en à ton enseignant : on reverra ça ensemble." },
];

export function Bilan({ seance, projet }: EtapeProps) {
    const [humeur, setHumeur] = useState<string | null>(null);
    const choisie = HUMEURS.find((h) => h.id === humeur);
    return (
        <div className="@container flex min-h-0 flex-1">
            <div className="flex min-h-0 flex-1 gap-5 @max-[640px]:flex-col @max-[640px]:gap-3">
                <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                    <p className="m-0 text-[17px] font-black"><span aria-hidden="true">📝</span> Aujourd'hui, j'ai appris que&nbsp;:</p>
                    <ul className="m-0 flex list-none flex-col gap-2 p-0">
                        {projet.bilan.map((b) => (
                            <li key={b} className="flex items-center gap-3 rounded-2xl bg-[#EFFCF3] px-4 py-[clamp(8px,1.4dvh,13px)] text-[clamp(15px,2.1dvh,17px)] font-extrabold">
                                <span aria-hidden="true" className="text-xl">⭐</span> {b}
                            </li>
                        ))}
                    </ul>
                    <fieldset className="m-0 mt-1 flex flex-col gap-2 border-0 p-0">
                        <legend className="mb-2 p-0 text-[17px] font-black">Comment ça s'est passé pour toi&nbsp;?</legend>
                        <div className="grid grid-cols-3 gap-2.5">
                            {HUMEURS.map((h) => (
                                <button
                                    key={h.id}
                                    onClick={() => setHumeur(h.id)}
                                    aria-pressed={humeur === h.id}
                                    className={`ge-btn flex min-h-[56px] items-center justify-center gap-2 rounded-[18px] border-[3px] px-2 text-[16px] font-extrabold ${humeur === h.id ? "border-[#F59E0B] bg-[#FFF8E6]" : "border-[#E2E9F2] bg-white"}`}
                                >
                                    <span aria-hidden="true" className="text-[28px] leading-none">{h.icone}</span> {h.nom}
                                </button>
                            ))}
                        </div>
                        <p aria-live="polite" className={`m-0 rounded-2xl px-4 py-2 text-[15px] font-bold text-[#2B4A6B] ${choisie ? "bg-[#FFF8E6]" : ""}`}>{choisie?.reponse}</p>
                    </fieldset>
                </div>

                <div className="flex w-[clamp(240px,34%,320px)] shrink-0 flex-col gap-3 @max-[640px]:w-auto @max-[640px]:flex-row">
                    <div className="flex flex-1 flex-col items-center justify-center gap-1.5 rounded-[26px] bg-gradient-to-b from-[#FFF6CF] to-[#FFD866] p-5 text-center @max-[640px]:flex-row @max-[640px]:gap-3 @max-[640px]:p-3.5 @max-[640px]:text-left">
                        <span aria-hidden="true" className="grid size-[clamp(72px,12dvh,104px)] shrink-0 place-items-center rounded-full bg-white text-[clamp(38px,6.5dvh,56px)] shadow-[0_0_0_8px_rgb(255_255_255/0.5)] @max-[640px]:size-16 @max-[640px]:text-3xl">{seance.badge.icone}</span>
                        <span className="flex flex-col">
                            <span className="mt-2 text-[12.5px] font-black uppercase text-[#92400E] @max-[640px]:mt-0">Badge gagné</span>
                            <span className="text-[clamp(18px,2.6dvh,22px)] font-black">{seance.badge.nom}</span>
                        </span>
                    </div>
                    <div className="rounded-[20px] bg-[#F3F6FA] px-4 py-3 @max-[640px]:flex @max-[640px]:w-[45%] @max-[640px]:flex-col @max-[640px]:justify-center">
                        <p className="m-0 text-[12.5px] font-black uppercase text-[#8A9AB0]">La prochaine fois</p>
                        <p className="m-0 text-[16px] font-black leading-snug">{seance.prochaine}</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
