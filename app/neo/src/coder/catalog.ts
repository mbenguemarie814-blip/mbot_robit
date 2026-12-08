// ─── Catalogue des blocs ────────────────────────────────────────────────────
// Les libellés reprennent les noms exacts des blocs Scratch en français
// (ceux du guide des séances), plus une famille « Robot » pour faire bouger
// le vrai robot connecté.
//
// Dans `label`, [nom:type] est une case :
//   num, text  → case à taper (accepte aussi un bloc rond)
//   bool       → case pointue (accepte un bloc pointu)
//   costume, sprite, var, msg, dir, onoff, drag → menu déroulant
// {flag} dessine le drapeau vert.

export type Category = "events" | "control" | "looks" | "motion" | "sensing" | "operators" | "variables" | "robot";
export type Shape = "hat" | "stack" | "c" | "c2" | "cap" | "reporter" | "boolean";
export type ArgKind = "num" | "text" | "bool" | "costume" | "sprite" | "var" | "msg" | "dir" | "onoff" | "drag";

export interface BlockDef {
    op: string;
    cat: Category;
    shape: Shape;
    label: string;
    /** Libellé de la deuxième bouche (« sinon »). */
    label2?: string;
    /** Le bloc C n'a pas de suite (répéter indéfiniment). */
    capBottom?: boolean;
    defaults?: Record<string, string>;
    /** Pas affiché dans la palette (ex. lecture de variable, générée à part). */
    hidden?: boolean;
}

export const CATEGORIES: { id: Category; name: string; color: string }[] = [
    { id: "events", name: "Événements", color: "var(--color-blk-events)" },
    { id: "motion", name: "Mouvement", color: "var(--color-blk-motion)" },
    { id: "looks", name: "Apparence", color: "var(--color-blk-looks)" },
    { id: "control", name: "Contrôle", color: "var(--color-blk-control)" },
    { id: "sensing", name: "Capteurs", color: "var(--color-blk-sensing)" },
    { id: "operators", name: "Opérateurs", color: "var(--color-blk-operators)" },
    { id: "variables", name: "Variables", color: "var(--color-blk-variables)" },
    { id: "robot", name: "Robot", color: "var(--color-blk-robot)" },
];

export const CAT_COLOR: Record<Category, string> = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.color])) as Record<Category, string>;

const defs: BlockDef[] = [
    // Événements
    { op: "whenFlag", cat: "events", shape: "hat", label: "quand {flag} est cliqué" },
    { op: "whenClicked", cat: "events", shape: "hat", label: "quand ce sprite est cliqué" },
    { op: "whenReceive", cat: "events", shape: "hat", label: "quand je reçois [msg:msg]", defaults: { msg: "main" } },
    { op: "broadcast", cat: "events", shape: "stack", label: "envoyer à tous [msg:msg]", defaults: { msg: "main" } },
    { op: "broadcastWait", cat: "events", shape: "stack", label: "envoyer à tous [msg:msg] et attendre", defaults: { msg: "main" } },

    // Mouvement
    { op: "move", cat: "motion", shape: "stack", label: "avancer de [n:num] pas", defaults: { n: "10" } },
    { op: "turnRight", cat: "motion", shape: "stack", label: "tourner ↻ de [deg:num] degrés", defaults: { deg: "15" } },
    { op: "turnLeft", cat: "motion", shape: "stack", label: "tourner ↺ de [deg:num] degrés", defaults: { deg: "15" } },
    { op: "pointDir", cat: "motion", shape: "stack", label: "s'orienter à [deg:num] degrés", defaults: { deg: "90" } },
    { op: "goto", cat: "motion", shape: "stack", label: "aller à x: [x:num] y: [y:num]", defaults: { x: "0", y: "0" } },
    { op: "glide", cat: "motion", shape: "stack", label: "glisser en [secs:num] secondes à x: [x:num] y: [y:num]", defaults: { secs: "1", x: "0", y: "0" } },
    { op: "changeX", cat: "motion", shape: "stack", label: "ajouter [d:num] à x", defaults: { d: "10" } },
    { op: "changeY", cat: "motion", shape: "stack", label: "ajouter [d:num] à y", defaults: { d: "10" } },
    { op: "setDrag", cat: "sensing", shape: "stack", label: "mettre mode de glissement à [mode:drag]", defaults: { mode: "glissable" } },
    { op: "xPos", cat: "motion", shape: "reporter", label: "abscisse x" },
    { op: "yPos", cat: "motion", shape: "reporter", label: "ordonnée y" },

    // Apparence
    { op: "sayFor", cat: "looks", shape: "stack", label: "dire [text:text] pendant [secs:num] secondes", defaults: { text: "Bonjour !", secs: "2" } },
    { op: "say", cat: "looks", shape: "stack", label: "dire [text:text]", defaults: { text: "Bonjour !" } },
    { op: "switchCostume", cat: "looks", shape: "stack", label: "basculer sur le costume [c:costume]" },
    { op: "nextCostume", cat: "looks", shape: "stack", label: "costume suivant" },
    { op: "show", cat: "looks", shape: "stack", label: "montrer" },
    { op: "hide", cat: "looks", shape: "stack", label: "cacher" },
    { op: "setSize", cat: "looks", shape: "stack", label: "mettre la taille à [s:num] %", defaults: { s: "100" } },
    { op: "costumeNumber", cat: "looks", shape: "reporter", label: "numéro du costume" },

    // Contrôle
    { op: "wait", cat: "control", shape: "stack", label: "attendre [secs:num] secondes", defaults: { secs: "1" } },
    { op: "repeat", cat: "control", shape: "c", label: "répéter [n:num] fois", defaults: { n: "10" } },
    { op: "forever", cat: "control", shape: "c", label: "répéter indéfiniment", capBottom: true },
    { op: "if", cat: "control", shape: "c", label: "si [cond:bool] alors" },
    { op: "ifElse", cat: "control", shape: "c2", label: "si [cond:bool] alors", label2: "sinon" },
    { op: "waitUntil", cat: "control", shape: "stack", label: "attendre jusqu'à ce que [cond:bool]" },
    { op: "stopScript", cat: "control", shape: "cap", label: "stop ce script" },

    // Capteurs
    { op: "mouseDistance", cat: "sensing", shape: "reporter", label: "distance de pointeur de souris" },
    { op: "touching", cat: "sensing", shape: "boolean", label: "touche le [s:sprite] ?" },
    { op: "touchingMouse", cat: "sensing", shape: "boolean", label: "touche le pointeur de souris ?" },
    { op: "mouseDown", cat: "sensing", shape: "boolean", label: "souris pressée ?" },
    { op: "mouseX", cat: "sensing", shape: "reporter", label: "souris x" },
    { op: "mouseY", cat: "sensing", shape: "reporter", label: "souris y" },
    { op: "timer", cat: "sensing", shape: "reporter", label: "chronomètre" },
    { op: "resetTimer", cat: "sensing", shape: "stack", label: "réinitialiser le chronomètre" },

    // Opérateurs
    { op: "lt", cat: "operators", shape: "boolean", label: "[a:num] < [b:num]", defaults: { a: "", b: "50" } },
    { op: "gt", cat: "operators", shape: "boolean", label: "[a:num] > [b:num]", defaults: { a: "", b: "50" } },
    { op: "eq", cat: "operators", shape: "boolean", label: "[a:text] = [b:text]", defaults: { a: "", b: "50" } },
    { op: "and", cat: "operators", shape: "boolean", label: "[a:bool] et [b:bool]" },
    { op: "or", cat: "operators", shape: "boolean", label: "[a:bool] ou [b:bool]" },
    { op: "not", cat: "operators", shape: "boolean", label: "non [a:bool]" },
    { op: "add", cat: "operators", shape: "reporter", label: "[a:num] + [b:num]", defaults: { a: "", b: "" } },
    { op: "sub", cat: "operators", shape: "reporter", label: "[a:num] - [b:num]", defaults: { a: "", b: "" } },
    { op: "random", cat: "operators", shape: "reporter", label: "nombre aléatoire entre [a:num] et [b:num]", defaults: { a: "1", b: "10" } },

    // Variables
    { op: "setVar", cat: "variables", shape: "stack", label: "mettre [v:var] à [value:text]", defaults: { value: "0" } },
    { op: "changeVar", cat: "variables", shape: "stack", label: "ajouter [value:num] à [v:var]", defaults: { value: "1" } },
    { op: "showVar", cat: "variables", shape: "stack", label: "montrer la variable [v:var]" },
    { op: "hideVar", cat: "variables", shape: "stack", label: "cacher la variable [v:var]" },
    { op: "varGet", cat: "variables", shape: "reporter", label: "[v:var]", hidden: true },

    // Robot (le vrai, connecté par Bluetooth / WiFi / USB)
    { op: "robotGo", cat: "robot", shape: "stack", label: "robot : [dir:dir] pendant [secs:num] secondes", defaults: { dir: "F", secs: "1" } },
    { op: "robotStart", cat: "robot", shape: "stack", label: "robot : [dir:dir]", defaults: { dir: "F" } },
    { op: "robotStop", cat: "robot", shape: "stack", label: "robot : stop" },
    { op: "robotSpeed", cat: "robot", shape: "stack", label: "robot : vitesse [v:num] %", defaults: { v: "80" } },
    { op: "robotLed", cat: "robot", shape: "stack", label: "robot : LED [on:onoff]", defaults: { on: "1" } },
    { op: "robotDance", cat: "robot", shape: "stack", label: "robot : danser" },
    { op: "robotDistance", cat: "robot", shape: "reporter", label: "distance du robot (cm)" },
    { op: "robotConnected", cat: "robot", shape: "boolean", label: "robot connecté ?" },
];

export const DEFS: Record<string, BlockDef> = Object.fromEntries(defs.map((d) => [d.op, d]));
export const ALL_DEFS = defs;

export type LabelPart = { text: string } | { flag: true } | { arg: string; kind: ArgKind };

export function parseLabel(label: string): LabelPart[] {
    const parts: LabelPart[] = [];
    const re = /\[(\w+):(\w+)\]|\{flag\}/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(label))) {
        if (m.index > last) parts.push({ text: label.slice(last, m.index) });
        if (m[0] === "{flag}") parts.push({ flag: true });
        else parts.push({ arg: m[1], kind: m[2] as ArgKind });
        last = m.index + m[0].length;
    }
    if (last < label.length) parts.push({ text: label.slice(last) });
    return parts;
}

export function argKinds(def: BlockDef): Record<string, ArgKind> {
    const out: Record<string, ArgKind> = {};
    for (const p of parseLabel(def.label)) if ("arg" in p) out[p.arg] = p.kind;
    return out;
}

export const isValueShape = (s: Shape) => s === "reporter" || s === "boolean";

export const DIR_OPTIONS: { value: string; label: string }[] = [
    { value: "F", label: "avancer" },
    { value: "B", label: "reculer" },
    { value: "L", label: "tourner à gauche" },
    { value: "R", label: "tourner à droite" },
];
