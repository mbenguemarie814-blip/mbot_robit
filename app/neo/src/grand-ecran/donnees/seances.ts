// ─── Les 12 séances, pour la version grand écran ────────────────────────────
// Thèmes, projets et mots à retenir : tableau de la fiche « App Néo – Coder,
// Apprendre et Contrôler expliqués ». Les objectifs sont un premier jet à
// relire par l'enseignant.
// `projet` = identifiant du projet Scratch de l'app (séances 2 à 4).

export interface SeanceGE {
    n: number;
    /** Nom court (bouton « Reprendre », chemin des séances). */
    court: string;
    titre: string;
    objectifs: string[];
    jardin: { titre: string; projet?: string };
    poubelle: { titre: string; projet?: string };
    mot: string;
}

export const SEANCES_GE: SeanceGE[] = [
    {
        n: 1, court: "Découverte", titre: "La découverte", mot: "besoin",
        objectifs: ["Découvrir le projet et le robot Néo", "Comprendre à quel besoin répond un objet intelligent"],
        jardin: { titre: "Découvrir le jardin intelligent" },
        poubelle: { titre: "Déchets et tri" },
    },
    {
        n: 2, court: "Scratch", titre: "L'atelier Scratch", mot: "si … alors",
        objectifs: ["Programmer avec des blocs", "Utiliser « si … alors » pour faire réagir un programme"],
        jardin: { titre: "La plante qui a soif", projet: "s2-plante-qui-a-soif" },
        poubelle: { titre: "Le jeu du tri", projet: "s2-jeu-du-tri" },
    },
    {
        n: 3, court: "Capteurs", titre: "Les capteurs", mot: "capteur",
        objectifs: ["Comprendre ce que mesure un capteur", "Faire réagir le programme à une mesure"],
        jardin: { titre: "Le capteur d'humidité", projet: "s3-capteur-humidite" },
        poubelle: { titre: "La poubelle qui s'ouvre toute seule", projet: "s3-poubelle-qui-s-ouvre" },
    },
    {
        n: 4, court: "Circuits", titre: "Circuits et système automatique", mot: "circuit",
        objectifs: ["Relier un capteur, un programme et un moteur", "Comprendre un système automatique"],
        jardin: { titre: "Le circuit de la pompe", projet: "s4-circuit-de-la-pompe" },
        poubelle: { titre: "L'œil, le cerveau et le moteur", projet: "s4-oeil-cerveau-moteur" },
    },
    {
        n: 5, court: "Mesurer", titre: "Mesurer et faire bouger", mot: "mesure",
        objectifs: ["Lire une mesure et la comparer", "Faire bouger un moteur"],
        jardin: { titre: "Mesurer l'humidité" },
        poubelle: { titre: "Découvrir le servomoteur" },
    },
    {
        n: 6, court: "Algorithme", titre: "De la mesure à la décision", mot: "algorithme",
        objectifs: ["Écrire les étapes d'une décision", "Passer d'une mesure à une action"],
        jardin: { titre: "Du capteur à la décision" },
        poubelle: { titre: "L'algorithme d'ouverture" },
    },
    {
        n: 7, court: "Automatiser", titre: "Automatiser", mot: "actionneur",
        objectifs: ["Commander un actionneur avec un programme", "Faire travailler le système tout seul"],
        jardin: { titre: "Automatiser l'arrosage" },
        poubelle: { titre: "Programmer la détection" },
    },
    {
        n: 8, court: "Programmer", titre: "Programmer et construire", mot: "programme",
        objectifs: ["Écrire le programme complet", "Commencer la construction"],
        jardin: { titre: "Programmer l'arrosage" },
        poubelle: { titre: "Construire la poubelle" },
    },
    {
        n: 9, court: "Construire", titre: "Construire le prototype", mot: "prototype",
        objectifs: ["Assembler et brancher le prototype", "Vérifier chaque branchement"],
        jardin: { titre: "Assembler le jardin" },
        poubelle: { titre: "Brancher l'électronique" },
    },
    {
        n: 10, court: "Tester", titre: "Tester et réparer", mot: "test",
        objectifs: ["Tester le prototype", "Trouver et réparer ce qui ne marche pas"],
        jardin: { titre: "Tests et diagnostic" },
        poubelle: { titre: "Tests et résolution de problèmes" },
    },
    {
        n: 11, court: "Améliorer", titre: "Améliorer", mot: "amélioration",
        objectifs: ["Proposer une amélioration", "Rendre le prototype plus fiable"],
        jardin: { titre: "Rendre le jardin plus fiable" },
        poubelle: { titre: "Améliorer et réduire les déchets" },
    },
    {
        n: 12, court: "Présenter", titre: "La grande présentation", mot: "présentation",
        objectifs: ["Présenter son projet à la classe", "Expliquer comment il fonctionne"],
        jardin: { titre: "Démonstration devant la classe" },
        poubelle: { titre: "Présentation finale" },
    },
];

export const seanceGE = (n: number) => SEANCES_GE.find((s) => s.n === n) ?? SEANCES_GE[0];
