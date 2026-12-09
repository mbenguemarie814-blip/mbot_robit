// ─── Progression affichée sur le grand écran ────────────────────────────────
// Calculée avec ce que l'app enregistre déjà (en attendant un vrai système
// d'étapes et de badges) :
//   badges        = « Premiers pas » + 1 par projet terminé
//   séances finies = séance en cours − 1

import { useEquipe, useProjects } from "@/lib/store";
import { seanceGE, type SeanceGE } from "./donnees/seances";

export interface Progression {
    seance: SeanceGE;
    badges: number;
    seancesFinies: number;
    /** Projet à rouvrir avec « Reprendre » (celui du thème du binôme, sinon l'autre). */
    projet?: string;
}

export function useProgression(): Progression {
    const equipe = useEquipe();
    const projects = useProjects();
    const seance = seanceGE(equipe.seance);
    const termines = Object.values(projects).filter((p) => p.status === "terminé").length;
    const projet = equipe.projet === "jardin"
        ? seance.jardin.projet ?? seance.poubelle.projet
        : seance.poubelle.projet ?? seance.jardin.projet;
    return {
        seance,
        badges: (equipe.premiersPas ? 1 : 0) + termines,
        seancesFinies: Math.max(0, seance.n - 1),
        projet,
    };
}
