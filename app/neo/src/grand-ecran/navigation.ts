// ─── Navigation du grand écran ──────────────────────────────────────────────
// On change seulement l'adresse : pas de plein écran ni de blocage à
// l'horizontale (réservés au téléphone, voir go() dans lib/router.ts).

import { useSyncExternalStore } from "react";
import { href, type Route } from "@/lib/router";

export type Rubrique = "accueil" | "apprendre" | "creer" | "robot";

export function aller(route: Route) {
    window.location.hash = href(route);
}

/** Le bouton du menu à allumer pour cette page (aucun pour Commencer, Mes projets…). */
export function rubriqueDe(route: Route): Rubrique | null {
    switch (route.page) {
        case "accueil": return "accueil";
        case "apprendre": return "apprendre";
        case "coder": return "creer";
        case "connecter":
        case "controler": return "robot";
        default: return null;
    }
}

// ─── Bouton du menu survolé (la bulle de Néo change de phrase) ─────────────


let survol: Rubrique | null = null;
const abonnes = new Set<() => void>();

export function setSurvol(r: Rubrique | null) {
    if (survol === r) return;
    survol = r;
    abonnes.forEach((f) => f());
}

export function useSurvol(): Rubrique | null {
    return useSyncExternalStore(
        (f) => { abonnes.add(f); return () => { abonnes.delete(f); }; },
        () => survol,
    );
}
