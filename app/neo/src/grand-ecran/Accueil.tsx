// ─── Accueil grand écran ────────────────────────────────────────────────────
// Partie centrale (titre, 2 boutons, photo avec Néo) puis les 4 cartes.
// Tout tient dans la hauteur de l'écran : les tailles suivent la place
// disponible (unités cqh / cqw du conteneur).

import { useEquipe } from "@/lib/store";
import { useRobot } from "@/hooks/use-robot";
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
            <Cartes />
        </div>
    );
}

// ─── Les 4 grandes cartes du bas ────────────────────────────────────────────

interface Carte {
    titre: string;
    texte: string;
    etiquette: string;
    couleur: string;
    /** Fond de la partie image (dégradé), ou photo plein cadre. */
    fond?: string;
    image: string;
    /** Taille et marge haute de l'image, en % de la partie image (comme la maquette). */
    imageH?: string;
    imageMt?: string;
    photo?: { alt: string; position: string };
    ouvrir: () => void;
}

function Cartes() {
    const { seance, badges, seancesFinies } = useProgression();
    const { isConnected } = useRobot();
    const s = (n: number) => (n > 1 ? "s" : "");

    const cartes: Carte[] = [
        {
            titre: "Apprendre", texte: "Tes séances et tes missions", etiquette: `Séance ${seance.n}`, couleur: "#F59E0B",
            fond: "linear-gradient(160deg, #FFE9A8, #FFD45C)", image: "neo-lit.png", imageH: "84%", imageMt: "5%",
            ouvrir: () => aller({ page: "apprendre" }),
        },
        {
            titre: "Créer", texte: "Code avec les blocs Scratch", etiquette: "Atelier", couleur: "#7C3AED",
            fond: "linear-gradient(160deg, #E4D6FF, #C4A8FF)", image: "neo-code.png", imageH: "72%", imageMt: "15%",
            ouvrir: () => aller({ page: "coder" }),
        },
        {
            titre: "Mon robot", texte: isConnected ? "Néo est relié : pilote-le !" : "Relie Néo et pilote-le", etiquette: isConnected ? "Connecté" : "Non connecté", couleur: "#16803D",
            image: "photo-robot.jpg", photo: { alt: "Des élèves programment un robot", position: "50% 35%" },
            ouvrir: () => aller({ page: isConnected ? "controler" : "connecter" }),
        },
        {
            titre: "Mes badges", texte: `${badges} badge${s(badges)} · ${seancesFinies} séance${s(seancesFinies)} finie${s(seancesFinies)}`, etiquette: `⭐ ${badges}`, couleur: "#DB2777",
            fond: "linear-gradient(160deg, #FFD6EA, #FFA8CF)", image: "neo-saute.png", imageH: "86%", imageMt: "4%",
            ouvrir: () => aller({ page: "projets" }),
        },
    ];

    return (
        <section aria-label="Que veux-tu faire ?" className="ge-cartes grid h-[clamp(200px,35dvh,318px)] shrink-0 grid-cols-4 gap-5 pb-[30px]">
            {cartes.map((c) => (
                <button
                    key={c.titre}
                    onClick={c.ouvrir}
                    aria-label={`${c.titre} : ${c.texte} (${c.etiquette.replace("⭐", "étoiles :")})`}
                    className="ge-carte flex min-h-0 flex-col overflow-hidden rounded-[32px] border-[3px] border-white bg-white text-left shadow-[0_14px_30px_rgb(27_58_92/0.12)]"
                >
                    <div className="relative flex min-h-0 w-full flex-1 items-start justify-center overflow-hidden" style={{ background: c.fond ?? "#fff" }}>
                        {c.photo ? (
                            <img src={`/assets/grand-ecran/${c.image}`} alt={c.photo.alt} className="absolute inset-0 size-full object-cover" style={{ objectPosition: c.photo.position }} />
                        ) : (
                            <img src={`/assets/grand-ecran/${c.image}`} alt="" className="object-contain" style={{ height: c.imageH, marginTop: c.imageMt }} />
                        )}
                        <span className="absolute left-3.5 top-3.5 rounded-[14px] px-3 py-[5px] text-[13px] font-black text-white shadow-[0_4px_10px_rgb(0_0_0/0.15)]" style={{ background: c.couleur }}>
                            {c.etiquette}
                        </span>
                    </div>
                    <div className="flex w-full items-center gap-3 px-[18px] max-xl:gap-2 max-xl:px-3.5 pb-[clamp(10px,2dvh,18px)] pt-[clamp(8px,1.8dvh,16px)]">
                        <div className="flex min-w-0 grow flex-col gap-[3px]">
                            <span className="text-[clamp(18px,2.4dvh,22px)] font-black text-[#1B3A5C]">{c.titre}</span>
                            <span className="line-clamp-2 text-[clamp(12.5px,1vw,14px)] font-extrabold leading-[1.3] text-[#5B6F86]">{c.texte}</span>
                        </div>
                        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full shadow-[0_5px_0_rgb(0_0_0/0.15)] max-xl:size-11" style={{ background: c.couleur }}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                        </span>
                    </div>
                </button>
            ))}
        </section>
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
            <div className="ge-texte flex w-[min(640px,48%)] shrink-0 flex-col justify-center gap-[clamp(10px,2.2cqh,18px)]">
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
                    <div className="ge-photo absolute left-[4.4%] top-[1.2%] h-[78.3%] w-[76.5%] rotate-2 overflow-hidden rounded-[2.75em] border-[0.5em] border-white shadow-[0_24px_44px_rgb(27_58_92/0.18)]">
                        <img src="/assets/grand-ecran/photo-classe.jpg" alt="Des élèves travaillent sur les ordinateurs de la classe" className="size-full object-cover object-[50%_45%]" />
                    </div>

                    <div className="ge-badge absolute left-0 top-[60%] flex -rotate-3 items-center gap-[0.6em] rounded-[1.4em] bg-white px-[0.9em] py-[0.6em] shadow-[0_12px_24px_rgb(27_58_92/0.16)]">
                        <span aria-hidden="true" className="text-[1.5em]">🏅</span>
                        <span className="flex flex-col leading-[1.15]">
                            <span className="text-[0.94em] font-black">{badges} badge{badges > 1 ? "s" : ""} gagné{badges > 1 ? "s" : ""}</span>
                            <span className="text-[0.78em] font-extrabold text-[#5B6F86]">{badges ? "Bravo, continue !" : "Gagne ton premier badge !"}</span>
                        </span>
                    </div>

                    <div aria-live="polite" className="ge-bulle absolute right-[27.4%] top-[3.6%] rounded-[1.25em] rounded-br-[4px] bg-white px-[1em] py-[0.6em] shadow-[0_10px_22px_rgb(27_58_92/0.14)]">
                        <p className="m-0 whitespace-nowrap text-[1em] font-black text-[#16803D]">
                            {survol ? BULLE[survol] : equipe.eleve1 && equipe.eleve2 ? `Bienvenue ${equipe.eleve1} et ${equipe.eleve2} !` : BULLE.accueil}
                        </p>
                    </div>

                    <img
                        src="/assets/grand-ecran/neo-presente.png"
                        alt="Néo, ton guide"
                        className="ge-flotte ge-neo absolute right-[-0.9%] top-[10.4%] h-[70.3%] w-[34.7%] object-contain drop-shadow-[0_14px_18px_rgb(27_58_92/0.22)]"
                    />
                </div>
            </div>
        </section>
    );
}
