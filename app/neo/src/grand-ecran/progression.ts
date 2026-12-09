// ─── Progression affichée sur le grand écran ────────────────────────────────
// Calculée avec ce que l'app enregistre déjà (en attendant un vrai système
// d'étapes et de badges partagé avec le téléphone) :
//   séances finies = séance en cours − 1
//   badges         = 1 badge par séance finie (le badge de chaque séance,
//                    écrit dans seances.json)
// L'étape atteinte dans une séance n'est retenue que pendant la visite.

import { useSyncExternalStore } from "react";
import { useEquipe } from "@/lib/store";
import { contenuSeance, seanceGE, type SeanceGE, type Theme } from "./donnees/seances";

export type EtatSeance = "finie" | "aujourdhui" | "bientot";

export interface Progression {
    seance: SeanceGE;
    seancesFinies: number;
    badges: number;
    /** Badge de la séance en cours (le prochain à gagner). */
    prochainBadge?: { icone: string; nom: string };
    theme: Theme;
    /** Projet à rouvrir avec « Reprendre » (kit Scratch de l'app). */
    projet?: string;
}

export function useProgression(): Progression {
    const equipe = useEquipe();
    const seance = seanceGE(equipe.seance);
    const theme: Theme = equipe.projet ?? "jardin";
    const seancesFinies = Math.max(0, seance.n - 1);
    return {
        seance,
        seancesFinies,
        badges: seancesFinies,
        prochainBadge: contenuSeance(seance.n)?.badge,
        theme,
        projet: seance.kits[theme] ?? seance.kits[theme === "jardin" ? "poubelle" : "jardin"],
    };
}

export function etatSeance(n: number, enCours: number): EtatSeance {
    return n < enCours ? "finie" : n === enCours ? "aujourdhui" : "bientot";
}

// ── Étape atteinte pendant la visite (gardée tant que l'onglet est ouvert) ──

const CLE = "neo:ge-etapes-atteintes";
let atteintes: Record<number, number> = (() => {
    try { return JSON.parse(sessionStorage.getItem(CLE) ?? "{}"); } catch { return {}; }
})();
const abonnes = new Set<() => void>();

/** Nombre d'étapes faites dans la séance n (0 à 7). */
export function useEtapesFaites(n: number): number {
    return useSyncExternalStore(
        (f) => { abonnes.add(f); return () => { abonnes.delete(f); }; },
        () => atteintes[n] ?? 0,
    );
}

export function marquerEtapesFaites(n: number, faites: number) {
    if ((atteintes[n] ?? 0) >= faites) return;
    atteintes = { ...atteintes, [n]: faites };
    try { sessionStorage.setItem(CLE, JSON.stringify(atteintes)); } catch { /* rien */ }
    abonnes.forEach((f) => f());
}
