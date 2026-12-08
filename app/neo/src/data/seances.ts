// ─── Le parcours des 12 séances ─────────────────────────────────────────────
// D'après « App Néo – Coder, Apprendre et Contrôler expliqués » (tableau des
// 12 séances) et le guide « Néo – Tous nos projets Scratch ».

export interface Seance {
    n: number;
    /** Nom court écrit à côté de l'étape sur le chemin. */
    step: string;
    title: string;
    mot: string;
    jardin: { title: string; project?: string };
    poubelle: { title: string; project?: string };
}

export const SEANCES: Seance[] = [
    { n: 1, step: "Découverte", title: "La découverte", mot: "besoin", jardin: { title: "Découvrir le jardin intelligent" }, poubelle: { title: "Déchets et tri" } },
    { n: 2, step: "Scratch", title: "L'atelier Scratch", mot: "si … alors", jardin: { title: "La plante qui a soif", project: "s2-plante-qui-a-soif" }, poubelle: { title: "Le jeu du tri", project: "s2-jeu-du-tri" } },
    { n: 3, step: "Capteurs", title: "Les capteurs", mot: "capteur", jardin: { title: "Le capteur d'humidité", project: "s3-capteur-humidite" }, poubelle: { title: "La poubelle qui s'ouvre toute seule", project: "s3-poubelle-qui-s-ouvre" } },
    { n: 4, step: "Circuits", title: "Circuits et système automatique", mot: "circuit", jardin: { title: "Le circuit de la pompe", project: "s4-circuit-de-la-pompe" }, poubelle: { title: "L'œil, le cerveau et le moteur", project: "s4-oeil-cerveau-moteur" } },
    { n: 5, step: "Mesurer", title: "Mesurer et faire bouger", mot: "mesure", jardin: { title: "Mesurer l'humidité" }, poubelle: { title: "Découvrir le servomoteur" } },
    { n: 6, step: "Algorithme", title: "De la mesure à la décision", mot: "algorithme", jardin: { title: "Du capteur à la décision" }, poubelle: { title: "L'algorithme d'ouverture" } },
    { n: 7, step: "Automatiser", title: "Automatiser", mot: "actionneur", jardin: { title: "Automatiser l'arrosage" }, poubelle: { title: "Programmer la détection" } },
    { n: 8, step: "Programmer", title: "Programmer et construire", mot: "programme", jardin: { title: "Programmer l'arrosage" }, poubelle: { title: "Construire la poubelle" } },
    { n: 9, step: "Construire", title: "Construire le prototype", mot: "prototype", jardin: { title: "Assembler le jardin" }, poubelle: { title: "Brancher l'électronique" } },
    { n: 10, step: "Tester", title: "Tester et réparer", mot: "test", jardin: { title: "Tests et diagnostic" }, poubelle: { title: "Tests et résolution de problèmes" } },
    { n: 11, step: "Améliorer", title: "Améliorer", mot: "amélioration", jardin: { title: "Rendre le jardin plus fiable" }, poubelle: { title: "Améliorer et réduire les déchets" } },
    { n: 12, step: "Présenter", title: "La grande présentation", mot: "présentation", jardin: { title: "Démonstration devant la classe" }, poubelle: { title: "Présentation finale" } },
];

export const seance = (n: number) => SEANCES.find((s) => s.n === n) ?? SEANCES[0];
