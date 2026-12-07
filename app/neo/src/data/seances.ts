// ─── Le parcours des 12 séances ─────────────────────────────────────────────
// Séances 2 à 6 : d'après le guide « Néo – Tous nos projets Scratch ».
// Les séances 7 à 12 ne sont pas encore écrites : elles s'affichent « à venir ».

export interface Seance {
    n: number;
    /** Nom court sur le chemin. */
    step: string;
    title: string;
    idee?: string;
    mot?: string;
    jardin?: { title: string; project?: string };
    poubelle?: { title: string; project?: string };
    ready: boolean;
}

export const SEANCES: Seance[] = [
    { n: 1, step: "Découverte", title: "Découverte de Néo et du projet", ready: true },
    {
        n: 2, step: "Scratch", title: "Premiers programmes sur Scratch",
        idee: "Un programme décide avec « si … alors ».", mot: "si … alors",
        jardin: { title: "La plante qui a soif", project: "s2-plante-qui-a-soif" },
        poubelle: { title: "Le jeu du tri", project: "s2-jeu-du-tri" },
        ready: true,
    },
    {
        n: 3, step: "Capteurs", title: "Les capteurs",
        idee: "Un capteur « sent » ce qui se passe.", mot: "capteur",
        jardin: { title: "Le capteur d'humidité", project: "s3-capteur-humidite" },
        poubelle: { title: "La poubelle qui s'ouvre toute seule", project: "s3-poubelle-qui-s-ouvre" },
        ready: true,
    },
    {
        n: 4, step: "Circuits", title: "Circuits et système automatique",
        idee: "Je sens → je décide → j'agis.", mot: "circuit",
        jardin: { title: "Le circuit de la pompe", project: "s4-circuit-de-la-pompe" },
        poubelle: { title: "L'œil, le cerveau et le moteur", project: "s4-oeil-cerveau-moteur" },
        ready: true,
    },
    {
        n: 5, step: "Mesurer", title: "Mesurer et faire bouger",
        jardin: { title: "Mesurer l'humidité : choisir le bon moment pour arroser" },
        poubelle: { title: "Le moteur du couvercle : trouver le bon angle d'ouverture" },
        ready: false,
    },
    {
        n: 6, step: "Algorithme", title: "Du capteur à la décision",
        jardin: { title: "L'algorithme d'arrosage" },
        poubelle: { title: "L'algorithme d'ouverture complet" },
        ready: false,
    },
    ...[7, 8, 9, 10, 11, 12].map((n) => ({ n, step: `Séance ${n}`, title: "À venir", ready: false })),
];

export const seance = (n: number) => SEANCES.find((s) => s.n === n) ?? SEANCES[0];
