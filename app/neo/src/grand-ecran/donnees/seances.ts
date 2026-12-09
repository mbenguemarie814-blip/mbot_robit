// ─── Les séances, pour la version grand écran ───────────────────────────────
// SOURCE UNIQUE DU CONTENU : seances.json (histoires, objectifs, vidéo, leçon,
// activité, quiz, mission, bilan, mot à retenir, badge). Pour ajouter les
// séances 7 à 12, il suffit de les écrire dans seances.json : elles
// s'afficheront sans changer le code.
//
// Ce fichier ne garde que ce qui sert à la navigation : le nom court des
// 12 séances (Mon parcours) et le lien vers les kits Scratch de l'app.

import contenu from "./seances.json";

// ── Forme du JSON ───────────────────────────────────────────────────────────

export type EtapeId = "intro" | "video" | "lecon" | "act" | "quiz" | "mission" | "bilan";
export type Theme = "jardin" | "poubelle";

export interface EtapeDef { id: EtapeId; nom: string; icone: string; duree: string; conseilNeo: string }

export type Activite =
    | { type: "classer"; titre: string; categories: { id: string; nom: string; couleur: string }[]; cartes: { icone: string; nom: string; categorie: string }[] }
    | { type: "ordonner"; titre: string; blocsDansLOrdre: string[] };

export interface ContenuProjet {
    intro: { histoire: string; mission: string; objectifs: string[] };
    /** url, sousTitres (.vtt) et affiche (image) : la vraie vidéo ; sans url, vidéo d'attente. */
    video: { titre: string; aRegarder: string[]; url?: string; sousTitres?: string; affiche?: string };
    lecon: { icone: string; titre: string; texte: string }[];
    activite: Activite;
    quiz: { question: string; choix: string[]; bonneReponse: number; explication: string }[];
    mission: { titre: string; icone: string; outil: string; bouton: string; etapes: string[] };
    bilan: string[];
}

export interface ContenuSeance {
    numero: number;
    titre: string;
    motARetenir: string;
    definition: string;
    prochaine: string;
    badge: { icone: string; nom: string };
    projets: Record<Theme, ContenuProjet>;
}

const data = contenu as unknown as { etapes: EtapeDef[]; seances: ContenuSeance[] };

export const ETAPES: EtapeDef[] = data.etapes;

/** Le contenu d'une séance, s'il est écrit dans le JSON. */
export const contenuSeance = (n: number): ContenuSeance | undefined => data.seances.find((s) => s.numero === n);

/** Durée totale d'une séance (somme des étapes, ex. « 50 min »). */
export const DUREE_SEANCE = ETAPES.reduce((t, e) => t + (parseInt(e.duree) || 0), 0);

// ── Les 12 séances du parcours ──────────────────────────────────────────────

export interface SeanceGE {
    n: number;
    /** Nom court (Mon parcours, bouton « Reprendre »). */
    court: string;
    titre: string;
    /** Kits Scratch déjà dans l'app (identifiants de src/data/projects.ts). */
    kits: Partial<Record<Theme, string>>;
    contenu?: ContenuSeance;
}

/** Noms courts et titres de secours (séances pas encore écrites dans le JSON). */
const PARCOURS: { court: string; titre: string; kits?: Partial<Record<Theme, string>> }[] = [
    { court: "Découverte", titre: "La découverte" },
    { court: "Scratch", titre: "L'atelier Scratch", kits: { jardin: "s2-plante-qui-a-soif", poubelle: "s2-jeu-du-tri" } },
    { court: "Capteurs", titre: "Les capteurs", kits: { jardin: "s3-capteur-humidite", poubelle: "s3-poubelle-qui-s-ouvre" } },
    { court: "Circuits", titre: "Circuits et système automatique", kits: { jardin: "s4-circuit-de-la-pompe", poubelle: "s4-oeil-cerveau-moteur" } },
    { court: "Mesurer", titre: "Mesurer et faire bouger" },
    { court: "Décider", titre: "De la mesure à la décision" },
    { court: "Automatiser", titre: "Automatiser" },
    { court: "Programmer", titre: "Programmer et construire" },
    { court: "Prototype", titre: "Construire le prototype" },
    { court: "Tester", titre: "Tester et réparer" },
    { court: "Améliorer", titre: "Améliorer" },
    { court: "Présenter", titre: "La grande présentation" },
];

export const SEANCES_GE: SeanceGE[] = PARCOURS.map((p, i) => {
    const contenu = contenuSeance(i + 1);
    return { n: i + 1, court: p.court, titre: contenu?.titre ?? p.titre, kits: p.kits ?? {}, contenu };
});

export const seanceGE = (n: number) => SEANCES_GE.find((s) => s.n === n) ?? SEANCES_GE[0];
