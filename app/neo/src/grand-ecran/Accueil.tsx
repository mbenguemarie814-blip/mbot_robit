// ─── Accueil grand écran ────────────────────────────────────────────────────
// Partie centrale (titre, 2 boutons, photo avec Néo) puis les 4 cartes.
// Tout tient dans la hauteur de l'écran : les tailles suivent la place
// disponible (unités cqh / cqw du conteneur).

import { useEquipe } from "@/lib/store";
import { aller, useSurvol, type Rubrique } from "./navigation";
import { useProgression } from "./progression";

const BULLE: Record<Rubrique, string> = {
    accueil: "Bienvenue ! Je suis Néo, ton guide.",
    apprendre: "Suis les séances, une mission à la fois !",
    creer: "Viens coder avec les blocs, comme dans Scratch !",
    robot: "Relie-moi au robot et pilote-moi !",
};

export function AccueilGE() {
    return (
        <div className="flex h-full flex-col">
            <PartieCentrale />
            {/* Étape 4 : les 4 cartes */}
            <section aria-label="Que veux-tu faire ?" className="h-[clamp(200px,35dvh,318px)] shrink-0 pb-[30px]">
                <div className="h-full rounded-[32px] border-2 border-dashed border-[#1B3A5C]/15" />
            </section>
        </div>
    );
}

function PartieCentrale() {
    const equipe = useEquipe();
    const { seance, badges, projet } = useProgression();
    const survol = useSurvol();

    const reprendre = () => aller(projet ? { page: "coder", id: projet } : { page: "apprendre" });

    return (
        <section className="ge-centre flex min-h-0 flex-1 gap-6 pb-4 pt-2">
            {/* À gauche : le texte et les 2 boutons */}
            <div className="flex w-[min(640px,48%)] shrink-0 flex-col justify-center gap-[clamp(10px,2.2cqh,18px)]">
                <span className="flex h-[38px] items-center gap-2 self-start rounded-full bg-white px-4 text-base font-black text-[#16803D] shadow-[0_6px_14px_rgb(27_58_92/0.08)]">
                    <span aria-hidden="true">👋</span> Salut les explorateurs !
                </span>
                <h1 className="m-0 text-[clamp(34px,min(4vw,11.5cqh),56px)] font-black leading-[1.04] tracking-[-0.01em]">
                    Apprends, <span className="text-[#7C3AED]">code</span>
                    <br />
                    et <span className="text-[#16803D]">invente</span> avec <span className="text-[#F97316]">Néo</span>&nbsp;!
                </h1>
                <p className="m-0 max-w-[520px] text-[clamp(15px,min(1.4vw,3.4cqh),19px)] font-bold leading-[1.45] text-[#4A6480]">
                    Des aventures pour apprendre en jouant&nbsp;: programmer, piloter un robot et prendre soin de la planète.
                </p>
                <div className="mt-1 flex flex-wrap gap-3.5">
                    <button
                        onClick={() => aller({ page: "commencer" })}
                        className="ge-btn flex h-[62px] items-center gap-2.5 rounded-full bg-[#FACC15] px-[30px] text-xl font-black text-[#3A2400] shadow-[0_7px_0_#D9A400]"
                    >
                        <span aria-hidden="true">🚀</span> C'est parti&nbsp;!
                    </button>
                    <button
                        onClick={reprendre}
                        className="ge-btn flex h-[62px] items-center gap-3 rounded-full bg-white pl-2.5 pr-[22px] text-left text-lg font-black text-[#1B3A5C] shadow-[0_7px_0_#D5DEEA]"
                    >
                        <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-[#16803D]">
                            <svg width="18" height="18" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="#fff" /></svg>
                        </span>
                        <span className="flex flex-col leading-[1.15]">
                            <span>Reprendre&nbsp;: Séance {seance.n} · {seance.court}</span>
                            <span className="text-[13px] font-extrabold text-[#5B6F86]">{seance.titre}</span>
                        </span>
                    </button>
                </div>
            </div>

            {/* À droite : la photo de classe, Néo, sa bulle et les badges */}
            <div className="ge-scene relative min-w-0 flex-1">
                <div className="ge-scene-boite absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                    <div className="absolute left-[4.4%] top-[1.2%] h-[78.3%] w-[76.5%] rotate-2 overflow-hidden rounded-[2.75em] border-[0.5em] border-white shadow-[0_24px_44px_rgb(27_58_92/0.18)]">
                        <img src="/assets/grand-ecran/photo-classe.jpg" alt="Des élèves travaillent sur les ordinateurs de la classe" className="size-full object-cover object-[50%_45%]" />
                    </div>

                    <div className="absolute left-0 top-[60%] flex -rotate-3 items-center gap-[0.6em] rounded-[1.4em] bg-white px-[0.9em] py-[0.6em] shadow-[0_12px_24px_rgb(27_58_92/0.16)]">
                        <span aria-hidden="true" className="text-[1.5em]">🏅</span>
                        <span className="flex flex-col leading-[1.15]">
                            <span className="text-[0.94em] font-black">{badges} badge{badges > 1 ? "s" : ""} gagné{badges > 1 ? "s" : ""}</span>
                            <span className="text-[0.78em] font-extrabold text-[#5B6F86]">{badges ? "Bravo, continue !" : "Gagne ton premier badge !"}</span>
                        </span>
                    </div>

                    <div aria-live="polite" className="absolute right-[27.4%] top-[3.6%] rounded-[1.25em] rounded-br-[4px] bg-white px-[1em] py-[0.6em] shadow-[0_10px_22px_rgb(27_58_92/0.14)]">
                        <p className="m-0 whitespace-nowrap text-[1em] font-black text-[#16803D]">
                            {survol ? BULLE[survol] : equipe.eleve1 && equipe.eleve2 ? `Bienvenue ${equipe.eleve1} et ${equipe.eleve2} !` : BULLE.accueil}
                        </p>
                    </div>

                    <img
                        src="/assets/grand-ecran/neo-presente.png"
                        alt="Néo, ton guide"
                        className="ge-flotte absolute right-[-0.9%] top-[10.4%] h-[70.3%] w-[34.7%] object-contain drop-shadow-[0_14px_18px_rgb(27_58_92/0.22)]"
                    />
                </div>
            </div>
        </section>
    );
}
