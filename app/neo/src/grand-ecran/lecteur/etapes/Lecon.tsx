// ─── Étape 3 : Leçon ────────────────────────────────────────────────────────
// 3 cartes idées (icône, titre, texte) + bandeau violet du mot à retenir.

import { parler, peutParler } from "../../parler";
import type { EtapeProps } from "../Lecteur";

const FONDS = ["#E9FBEF", "#FFF6D9", "#EAF3FF"];

export function Lecon({ projet, seance }: EtapeProps) {
    return (
        <div className="@container flex min-h-0 flex-1 flex-col gap-4">
            <ul className="m-0 grid min-h-0 list-none grid-cols-3 gap-4 p-0 @max-[640px]:grid-cols-1 @max-[640px]:gap-2.5">
                {projet.lecon.map((idee, i) => (
                    <li key={idee.titre} className="flex min-h-[clamp(150px,27dvh,250px)] flex-col gap-2 rounded-[26px] @max-[640px]:min-h-0 p-[clamp(14px,2.4dvh,22px)] @max-[640px]:flex-row @max-[640px]:items-center @max-[640px]:gap-4" style={{ background: FONDS[i % 3] }}>
                        <span aria-hidden="true" className="text-[clamp(36px,6dvh,52px)] leading-none">{idee.icone}</span>
                        <span className="flex flex-col gap-1.5">
                            <span className="text-[clamp(18px,2.6dvh,21px)] font-black">{idee.titre}</span>
                            <span className="text-[clamp(14.5px,2dvh,16px)] font-bold leading-snug text-[#3D5A78]">{idee.texte}</span>
                        </span>
                    </li>
                ))}
            </ul>
            <MotARetenirBandeau mot={seance.motARetenir} definition={seance.definition} />
        </div>
    );
}

/** Bandeau violet : le mot à retenir, sa définition et 🔊 (lit le mot et la définition). */
export function MotARetenirBandeau({ mot, definition }: { mot: string; definition: string }) {
    return (
        <div className="mt-auto flex shrink-0 items-center gap-4 rounded-[24px] bg-gradient-to-r from-[#7C3AED] to-[#A855F7] px-5 py-3.5 text-white">
            <span aria-hidden="true" className="text-3xl">💡</span>
            <p className="m-0 flex min-w-0 flex-1 flex-col">
                <span className="text-[12px] font-black uppercase text-white/85">Le mot à retenir</span>
                <span className="text-[15px] font-extrabold text-white/90">
                    <span className="text-[clamp(20px,2.8dvh,24px)] font-black text-white">{mot}</span> — {definition}
                </span>
            </p>
            {peutParler() && (
                <button
                    onClick={() => parler(`${mot}. ${definition}.`)}
                    aria-label={`Écouter le mot « ${mot} » et sa définition`}
                    className="grid size-12 shrink-0 place-items-center rounded-full bg-white/20 text-xl hover:bg-white/30"
                >
                    <span aria-hidden="true">🔊</span>
                </button>
            )}
        </div>
    );
}
