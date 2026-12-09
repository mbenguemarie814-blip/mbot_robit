// ─── En-tête du grand écran (76 px) ─────────────────────────────────────────
// Logo à gauche, menu à 4 boutons au centre, binôme + état du robot à droite.

import { useState } from "react";
import { deconnecter, useSession } from "./connexion/ecole";
import { useEquipe } from "@/lib/store";
import { useRobot } from "@/hooks/use-robot";
import type { Route } from "@/lib/router";
import { aller, setSurvol, type Rubrique, rubriqueDe } from "./navigation";

const MENU: { id: Rubrique; emoji: string; label: string; couleur: string; to: Route }[] = [
    { id: "accueil", emoji: "🏠", label: "Accueil", couleur: "#2563EB", to: { page: "accueil" } },
    { id: "apprendre", emoji: "📚", label: "Apprendre", couleur: "#F59E0B", to: { page: "apprendre" } },
    { id: "creer", emoji: "🧩", label: "Créer", couleur: "#7C3AED", to: { page: "coder" } },
    { id: "robot", emoji: "🤖", label: "Mon robot", couleur: "#16803D", to: { page: "connecter" } },
];

export function EnTete({ route }: { route: Route }) {
    const actif = rubriqueDe(route);
    return (
        <header className="relative z-30 flex h-[76px] shrink-0 items-center gap-5 px-6 lg:px-12">
            <button onClick={() => aller({ page: "accueil" })} className="flex shrink-0 items-center gap-2.5 rounded-full text-left" aria-label="Les Aventures de Néo : accueil">
                <span className="grid size-[50px] place-items-center overflow-hidden rounded-full bg-white shadow-[0_6px_14px_rgb(27_58_92/0.12)]">
                    <img src="/assets/grand-ecran/neo-tete.png" alt="" className="h-8 w-[42px] object-contain" />
                </span>
                <span className="flex flex-col leading-none max-lg:hidden">
                    <span className="text-[12.5px] font-extrabold text-[#5B6F86]">Les Aventures de</span>
                    <span className="text-[25px] font-black text-[#16803D]">Néo</span>
                </span>
            </button>

            <div className="grow" />

            <nav aria-label="Navigation principale" className="flex items-center gap-1.5 rounded-[28px] bg-white p-1.5 shadow-[0_8px_20px_rgb(27_58_92/0.08)]">
                {MENU.map((m) => {
                    const on = m.id === actif;
                    return (
                        <button
                            key={m.id}
                            onClick={() => { setSurvol(null); aller(m.to); }}
                            onPointerEnter={() => setSurvol(m.id)}
                            onPointerLeave={() => setSurvol(null)}
                            onFocus={() => setSurvol(m.id)}
                            onBlur={() => setSurvol(null)}
                            aria-current={on ? "page" : undefined}
                            className={`flex h-[46px] items-center gap-2 whitespace-nowrap rounded-[23px] pl-4 pr-5 text-[16.5px] font-black transition-colors max-lg:pl-3 max-lg:pr-4 max-lg:text-[15px] ${on ? "text-white" : "text-[#1B3A5C] hover:bg-[#EEF4FF]"}`}
                            style={on ? { background: m.couleur, boxShadow: `0 6px 14px ${m.couleur}55` } : undefined}
                        >
                            <span aria-hidden="true" className="text-lg">{m.emoji}</span>
                            {m.label}
                        </button>
                    );
                })}
            </nav>

            <div className="grow" />

            <Binome />
        </header>
    );
}

/** Le binôme et le point d'état du robot ; un clic ouvre un petit menu
 *  (Connecter Néo, Changer d'équipe). */
function Binome() {
    const equipe = useEquipe();
    const { isConnected, robot } = useRobot();
    const session = useSession();
    const [ouvert, setOuvert] = useState(false);
    const noms = equipe.eleve1 && equipe.eleve2 ? `${equipe.eleve1} & ${equipe.eleve2}` : equipe.name || "Mon équipe";
    const initiales = equipe.eleve1 && equipe.eleve2
        ? (equipe.eleve1[0] + equipe.eleve2[0]).toUpperCase()
        : (equipe.name?.trim()[0] ?? "?").toUpperCase();
    const etat = isConnected ? `Néo connecté${robot ? ` (${robot.nickname ?? robot.name})` : ""}` : "Néo non connecté";

    return (
        <div className="relative shrink-0">
        <button
            onClick={() => setOuvert(!ouvert)}
            aria-expanded={ouvert}
            aria-label={`${noms}. ${etat}. Menu de l'équipe`}
            title={etat}
            className="flex h-[46px] shrink-0 items-center gap-2 rounded-[23px] bg-white pl-1.5 pr-2 shadow-[0_8px_20px_rgb(27_58_92/0.08)]"
        >
            <span className="grid size-[34px] place-items-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#7C3AED] text-[13px] font-black text-white">{initiales}</span>
            <span className="max-w-[180px] truncate whitespace-nowrap text-[14.5px] font-black text-[#1B3A5C] max-xl:hidden">{noms}</span>
            <span aria-hidden="true" className={`mx-1.5 size-2.5 rounded-full ${isConnected ? "bg-[#22C55E]" : "bg-[#E5484D]"}`} />
        </button>
        {ouvert && (
            <div className="absolute right-0 top-[54px] z-40 w-[240px] rounded-2xl bg-white p-2 shadow-[0_14px_30px_rgb(27_58_92/0.18)]">
                <button onClick={() => { setOuvert(false); aller({ page: "connecter" }); }} className="flex h-11 w-full items-center gap-2 rounded-xl px-3 text-left text-[15px] font-black hover:bg-[#F3F6FA]">
                    <span aria-hidden="true">🤖</span> Connecter Néo
                </button>
                {session?.role === "eleve" && (
                    <button onClick={() => { setOuvert(false); deconnecter(); }} className="flex h-11 w-full items-center gap-2 rounded-xl px-3 text-left text-[15px] font-black text-[#C62828] hover:bg-[#FFF1F1]">
                        <span aria-hidden="true">↩</span> Changer d'équipe
                    </button>
                )}
            </div>
        )}
        </div>
    );
}
