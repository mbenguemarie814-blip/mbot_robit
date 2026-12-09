// ─── Étape 1 : Intro ────────────────────────────────────────────────────────
// Image du projet, histoire courte, « Ta mission aujourd'hui », 3 objectifs.

import type { EtapeProps } from "../Lecteur";

export function Intro({ projet, theme, kit }: EtapeProps) {
    const { histoire, mission, objectifs } = projet.intro;
    return (
        <div className="@container flex min-h-0 flex-1">
            <div className="flex min-h-0 flex-1 gap-6 @max-[640px]:flex-col @max-[640px]:gap-4">
                <div
                    className="grid w-[38%] shrink-0 place-items-center overflow-hidden rounded-[28px] @max-[640px]:h-[30%] @max-[640px]:w-full"
                    style={{ background: theme === "jardin" ? "linear-gradient(180deg,#EFFCF3,#CFF3DC)" : "linear-gradient(180deg,#EEF4FF,#D3E2FF)" }}
                >
                    {kit ? (
                        <img src={`/assets/projets/${kit}.png`} alt={`Le projet ${theme === "jardin" ? "Jardin" : "Poubelle"} de la séance`} className="size-full object-contain p-3" />
                    ) : (
                        <span role="img" aria-label={theme === "jardin" ? "Une plante dans son pot" : "Une poubelle"} className="text-[clamp(72px,14dvh,140px)] drop-shadow-[0_10px_12px_rgb(27_58_92/0.15)]">
                            {theme === "jardin" ? "🪴" : "🗑️"}
                        </span>
                    )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-[clamp(10px,2dvh,18px)]">
                    <p className="m-0 text-[clamp(16px,2.3dvh,20px)] font-bold leading-relaxed text-[#2B4A6B]">{histoire}</p>
                    <div className="flex items-center gap-3 rounded-[22px] bg-[#FFF3C4] px-5 py-3.5">
                        <span aria-hidden="true" className="text-4xl">🎯</span>
                        <span className="flex flex-col">
                            <span className="text-[12.5px] font-black uppercase text-[#B45309]">Ta mission aujourd'hui</span>
                            <span className="text-[clamp(17px,2.4dvh,20px)] font-black text-[#3A2400]">{mission}</span>
                        </span>
                    </div>
                    <ul aria-label="Les objectifs" className="m-0 flex list-none flex-wrap gap-2.5 p-0">
                        {objectifs.map((o) => (
                            <li key={o} className="flex items-center gap-2 rounded-2xl bg-[#F3F6FA] px-4 py-2.5 text-[15px] font-extrabold">
                                <span aria-hidden="true">✅</span> {o}
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
}
