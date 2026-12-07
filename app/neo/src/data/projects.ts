// ─── Les projets des séances (kit élève + correction enseignant) ────────────
// Repris du guide « Néo – Tous nos projets Scratch » : mêmes sprites, mêmes
// positions, mêmes programmes. Le kit n'a que les dessins ; la correction
// contient le code.

import { B, S, type Costume, type Project, type Script, type SpriteDef, type Theme, type VarDef } from "@/coder/model";

const A = "/assets";

export const C = {
    neo: (): Costume => ({ name: "Néo", src: `${A}/neo.png`, w: 100, h: 100 }),
    pile: (): Costume => ({ name: "pile", src: `${A}/costumes/pile.svg`, w: 70, h: 100 }),
    interOuvert: (): Costume => ({ name: "ouvert", src: `${A}/costumes/interrupteur-ouvert.svg`, w: 100, h: 64, cx: 50, cy: 40 }),
    interFerme: (): Costume => ({ name: "fermé", src: `${A}/costumes/interrupteur-ferme.svg`, w: 100, h: 64, cx: 50, cy: 40 }),
    pompeArretee: (): Costume => ({ name: "arrêtée", src: `${A}/costumes/pompe-arretee.svg`, w: 130, h: 150, cx: 55, cy: 52 }),
    pompeMarche: (): Costume => ({ name: "marche", src: `${A}/costumes/pompe-marche.svg`, w: 130, h: 150, cx: 55, cy: 52 }),
    planteJoyeuse: (): Costume => ({ name: "joyeuse", src: `${A}/costumes/plante-joyeuse.svg`, w: 200, h: 220, cx: 100, cy: 120 }),
    planteTriste: (): Costume => ({ name: "triste", src: `${A}/costumes/plante-triste.svg`, w: 200, h: 220, cx: 100, cy: 120 }),
    poubelleFermee: (): Costume => ({ name: "fermée", src: `${A}/costumes/poubelle-fermee.svg`, w: 160, h: 210, cx: 80, cy: 120 }),
    poubelleOuverte: (): Costume => ({ name: "ouverte", src: `${A}/costumes/poubelle-ouverte.svg`, w: 160, h: 210, cx: 80, cy: 120 }),
    oeil: (): Costume => ({ name: "œil", src: `${A}/costumes/oeil.svg`, w: 90, h: 60 }),
    cerveau: (): Costume => ({ name: "cerveau", src: `${A}/costumes/cerveau.svg`, w: 110, h: 90 }),
    arrosoir: (): Costume => ({ name: "arrosoir", src: `${A}/costumes/arrosoir.png`, w: 120, h: 87 }),
    bac: (couleur: "jaune" | "bleu" | "vert"): Costume => ({ name: `bac ${couleur}`, src: `${A}/costumes/bac-${couleur}.png`, w: 82, h: 104 }),
    emoji: (name: string, emoji: string): Costume => ({ name, emoji, w: 54, h: 54 }),
};

export const FONDS = {
    jardin: `${A}/fonds/jardin.svg`,
    cour: `${A}/fonds/cour.svg`,
    circuit: `${A}/fonds/circuit.svg`,
};

function sprite(name: string, costumes: Costume[], x: number, y: number, size = 100, scripts: Script[] = []): SpriteDef {
    return { name, costumes, costume: 0, x, y, size, visible: true, scripts };
}

export interface Template {
    id: string;
    title: string;
    theme: Theme;
    seance: number;
    thumb: string;
    summary: string;
    /** Le projet ; `withCode` = la correction. */
    build: (withCode: boolean) => Pick<Project, "backdrop" | "sprites" | "variables">;
}

// ─── Séance 2 – Poubelle : le jeu du tri ────────────────────────────────────

const DECHETS: { name: string; emoji: string; bon: "jaune" | "bleu" | "vert"; x: number; y: number }[] = [
    { name: "Bouteille", emoji: "🧴", bon: "jaune", x: -200, y: 115 },
    { name: "Sachet plastique", emoji: "🛍️", bon: "jaune", x: -110, y: 115 },
    { name: "Journal", emoji: "📰", bon: "bleu", x: -20, y: 115 },
    { name: "Carton", emoji: "📦", bon: "bleu", x: -200, y: 35 },
    { name: "Peau de banane", emoji: "🍌", bon: "vert", x: -110, y: 35 },
    { name: "Trognon de pomme", emoji: "🍎", bon: "vert", x: -20, y: 35 },
];

const jeuDuTri: Template = {
    id: "s2-jeu-du-tri",
    title: "Le jeu du tri",
    theme: "poubelle",
    seance: 2,
    thumb: `${A}/projets/s2-jeu-du-tri.png`,
    summary: "Glisse les 6 déchets dans le bon bac : chaque bon geste rapporte 1 point.",
    build: (code) => {
        const bacs = (["jaune", "bleu", "vert"] as const).map((c, i) => sprite(`Bac ${c}`, [C.bac(c)], -150 + i * 110, -110));
        const dechets = DECHETS.map((d) => {
            const mauvais = (["jaune", "bleu", "vert"] as const).filter((c) => c !== d.bon);
            const scripts = code
                ? [S(
                    B("whenFlag"),
                    B("setDrag", { mode: "glissable" }),
                    B("show"),
                    B("goto", { x: String(d.x), y: String(d.y) }),
                    B("forever", {}, [
                        B("if", { cond: B("and", { a: B("touching", { s: `Bac ${d.bon}` }), b: B("not", { a: B("mouseDown") }) }) }, [
                            B("changeVar", { v: "points", value: "1" }),
                            B("hide"),
                            B("stopScript"),
                        ]),
                        B("if", {
                            cond: B("and", {
                                a: B("or", { a: B("touching", { s: `Bac ${mauvais[0]}` }), b: B("touching", { s: `Bac ${mauvais[1]}` }) }),
                                b: B("not", { a: B("mouseDown") }),
                            }),
                        }, [
                            B("sayFor", { text: "Oups ! Pas ce bac.", secs: "1" }),
                            B("goto", { x: String(d.x), y: String(d.y) }),
                        ]),
                    ]),
                )]
                : [];
            const s = sprite(d.name, [C.emoji(d.name, d.emoji)], d.x, d.y, 100, scripts);
            s.draggable = true;
            return s;
        });
        const neo = sprite("Néo", [C.neo()], 185, -95, 80, code ? [S(
            B("whenFlag"),
            B("setVar", { v: "points", value: "0" }),
            B("sayFor", { text: "Glisse chaque déchet dans le bon bac !", secs: "3" }),
            B("waitUntil", { cond: B("eq", { a: B("varGet", { v: "points" }), b: "6" }) }),
            B("say", { text: "Bravo ! Tout est trié !" }),
        )] : []);
        return { backdrop: FONDS.cour, sprites: [...bacs, ...dechets, neo], variables: [{ name: "points", value: 0, visible: true }] };
    },
};

// ─── Séance 2 – Jardin : la plante qui a soif ───────────────────────────────

const planteQuiASoif: Template = {
    id: "s2-plante-qui-a-soif",
    title: "La plante qui a soif",
    theme: "jardin",
    seance: 2,
    thumb: `${A}/projets/s2-plante-qui-a-soif.png`,
    summary: "La plante perd de l'eau petit à petit ; quand il n'en reste presque plus, elle dit « J'ai soif ! ».",
    build: (code) => ({
        backdrop: FONDS.jardin,
        sprites: [
            sprite("Plante", [C.planteJoyeuse(), C.planteTriste()], 90, -30, 80, code ? [S(
                B("whenFlag"),
                B("setVar", { v: "humidité", value: "100" }),
                B("forever", {}, [
                    B("wait", { secs: "1" }),
                    B("changeVar", { v: "humidité", value: "-5" }),
                    B("if", { cond: B("lt", { a: B("varGet", { v: "humidité" }), b: "30" }) }, [
                        B("say", { text: "J'ai soif !" }),
                    ]),
                ]),
            )] : []),
            sprite("Néo", [C.neo()], -170, -90, 90),
        ],
        variables: [{ name: "humidité", value: 100, visible: true }],
    }),
};

// ─── Séance 3 – Jardin : le capteur d'humidité ──────────────────────────────

const capteurHumidite: Template = {
    id: "s3-capteur-humidite",
    title: "Le capteur d'humidité",
    theme: "jardin",
    seance: 3,
    thumb: `${A}/projets/s3-capteur-humidite.png`,
    summary: "Fais glisser le curseur « eau » : la plante est triste quand la terre est sèche, joyeuse quand on l'arrose.",
    build: (code) => ({
        backdrop: FONDS.jardin,
        sprites: [
            sprite("Plante", [C.planteJoyeuse(), C.planteTriste()], 110, -30, 80, code ? [S(
                B("whenFlag"),
                B("forever", {}, [
                    B("ifElse", { cond: B("lt", { a: B("varGet", { v: "eau" }), b: "30" }) }, [
                        B("switchCostume", { c: "triste" }),
                        B("say", { text: "J'ai soif !" }),
                    ], [
                        B("switchCostume", { c: "joyeuse" }),
                        B("say", { text: "" }),
                    ]),
                ]),
            )] : []),
            sprite("Arrosoir", [C.arrosoir()], -40, 70, 100, code ? [S(
                B("whenClicked"),
                B("changeVar", { v: "eau", value: "30" }),
            )] : []),
            sprite("Néo", [C.neo()], -180, -90, 90, code ? [S(
                B("whenFlag"),
                B("sayFor", { text: "Bouge le compteur d'eau : la plante a-t-elle soif ?", secs: "3" }),
            )] : []),
        ],
        variables: [{ name: "eau", value: 50, visible: true, slider: { min: 0, max: 100 } }],
    }),
};

// ─── Séance 3 – Poubelle : la poubelle qui s'ouvre toute seule ──────────────

const poubelleQuiSOuvre: Template = {
    id: "s3-poubelle-qui-s-ouvre",
    title: "La poubelle qui s'ouvre toute seule",
    theme: "poubelle",
    seance: 3,
    thumb: `${A}/projets/s3-poubelle-qui-s-ouvre.png`,
    summary: "Quand la souris (la main) s'approche, la poubelle s'ouvre ; quand elle s'éloigne, elle se referme.",
    build: (code) => ({
        backdrop: FONDS.cour,
        sprites: [
            sprite("Poubelle", [C.poubelleFermee(), C.poubelleOuverte()], 60, -40, 100, code ? [S(
                B("whenFlag"),
                B("forever", {}, [
                    B("ifElse", { cond: B("lt", { a: B("mouseDistance"), b: "80" }) }, [
                        B("switchCostume", { c: "ouverte" }),
                    ], [
                        B("switchCostume", { c: "fermée" }),
                    ]),
                ]),
            )] : []),
            sprite("Néo", [C.neo()], -175, 40, 100, code ? [S(
                B("whenFlag"),
                B("sayFor", { text: "Approche la souris de la poubelle !", secs: "3" }),
            )] : []),
        ],
        variables: [],
    }),
};

// ─── Séance 4 – Jardin : le circuit de la pompe ─────────────────────────────

const circuitPompe: Template = {
    id: "s4-circuit-de-la-pompe",
    title: "Le circuit de la pompe",
    theme: "jardin",
    seance: 4,
    thumb: `${A}/projets/s4-circuit-de-la-pompe.png`,
    summary: "Ferme l'interrupteur : le courant fait le tour du circuit, la pompe marche et la plante reçoit de l'eau.",
    build: (code) => {
        const suivreCourant = (on: string, off: string) => [S(
            B("whenFlag"),
            B("forever", {}, [
                B("ifElse", { cond: B("eq", { a: B("varGet", { v: "courant" }), b: "1" }) }, [
                    B("switchCostume", { c: on }),
                ], [
                    B("switchCostume", { c: off }),
                ]),
            ]),
        )];
        return {
            backdrop: FONDS.circuit,
            sprites: [
                sprite("Pile", [C.pile()], -170, 60),
                sprite("Interrupteur", [C.interOuvert(), C.interFerme()], -20, 115, 100, code ? [
                    S(B("whenFlag"), B("switchCostume", { c: "ouvert" }), B("setVar", { v: "courant", value: "0" })),
                    S(
                        B("whenClicked"),
                        B("nextCostume"),
                        B("ifElse", { cond: B("eq", { a: B("costumeNumber"), b: "2" }) }, [
                            B("setVar", { v: "courant", value: "1" }),
                        ], [
                            B("setVar", { v: "courant", value: "0" }),
                        ]),
                    ),
                ] : []),
                sprite("Pompe", [C.pompeArretee(), C.pompeMarche()], 130, 60, 100, code ? suivreCourant("marche", "arrêtée") : []),
                sprite("Plante", [C.planteJoyeuse(), C.planteTriste()], 186, -80, 70, code ? suivreCourant("joyeuse", "triste") : []),
                sprite("Néo", [C.neo()], -150, -100, 100, code ? [S(
                    B("whenFlag"),
                    B("sayFor", { text: "Clique sur l'interrupteur pour fermer le circuit !", secs: "3" }),
                )] : []),
            ],
            variables: [{ name: "courant", value: 0, visible: true }],
        };
    },
};

// ─── Séance 4 – Poubelle : l'œil, le cerveau et le moteur ───────────────────

const oeilCerveauMoteur: Template = {
    id: "s4-oeil-cerveau-moteur",
    title: "L'œil, le cerveau et le moteur",
    theme: "poubelle",
    seance: 4,
    thumb: `${A}/projets/s4-oeil-cerveau-moteur.png`,
    summary: "L'œil voit la main et dit « Main ! », le cerveau répond « Ouvre ! », puis la poubelle s'ouvre.",
    build: (code) => ({
        backdrop: FONDS.cour,
        sprites: [
            sprite("Poubelle", [C.poubelleFermee(), C.poubelleOuverte()], 60, -40, 100, code ? [
                S(B("whenFlag"), B("switchCostume", { c: "fermée" })),
                S(
                    B("whenReceive", { msg: "ouvre" }),
                    B("switchCostume", { c: "ouverte" }),
                    B("wait", { secs: "2" }),
                    B("switchCostume", { c: "fermée" }),
                ),
            ] : []),
            sprite("Œil", [C.oeil()], 60, 110, 80, code ? [S(
                B("whenFlag"),
                B("forever", {}, [
                    B("if", { cond: B("lt", { a: B("mouseDistance"), b: "100" }) }, [
                        B("sayFor", { text: "Main !", secs: "0.5" }),
                        B("broadcastWait", { msg: "main" }),
                    ]),
                ]),
            )] : []),
            sprite("Cerveau", [C.cerveau()], 185, -110, 80, code ? [S(
                B("whenReceive", { msg: "main" }),
                B("sayFor", { text: "Ouvre !", secs: "0.5" }),
                B("broadcastWait", { msg: "ouvre" }),
            )] : []),
            sprite("Néo", [C.neo()], -175, 40, 100, code ? [S(
                B("whenFlag"),
                B("sayFor", { text: "Approche la main de l'œil !", secs: "3" }),
            )] : []),
        ],
        variables: [],
    }),
};

export const TEMPLATES: Template[] = [jeuDuTri, planteQuiASoif, capteurHumidite, poubelleQuiSOuvre, circuitPompe, oeilCerveauMoteur];

export const templateById = (id: string) => TEMPLATES.find((t) => t.id === id);

/** Projet libre : Néo tout seul dans le jardin, prêt à coder (et à piloter le robot). */
export function blankProject(id: string, title: string): Project {
    const vars: VarDef[] = [];
    return {
        id,
        title,
        theme: "libre",
        backdrop: FONDS.jardin,
        sprites: [sprite("Néo", [C.neo()], 0, -40, 120)],
        variables: vars,
        status: "nouveau",
        updatedAt: Date.now(),
    };
}

export function projectFromTemplate(t: Template, withCode = false): Project {
    return {
        id: t.id,
        title: t.title,
        theme: t.theme,
        seance: t.seance,
        thumb: t.thumb,
        ...t.build(withCode),
        status: "nouveau",
        updatedAt: Date.now(),
    };
}
