// ─── L'école (maquette locale) : classes, équipes, codes en images ─────────
// En attendant le serveur de l'école (neo.lan), tout est gardé dans CE
// navigateur (localStorage). Les classes, équipes, scores et le compte
// enseignant sont des EXEMPLES. Le mot de passe enseignant n'est PAS une
// vraie protection : n'importe qui peut lire ce code. Le vrai contrôle des
// comptes se fera sur le serveur de l'école.

import { useSyncExternalStore } from "react";
import { setEquipe } from "@/lib/store";

export type ClasseId = "CE2" | "CM1" | "CM2";
export type ProjetClasse = "jardin" | "poubelle" | "les-deux";

/** Les 6 images du code secret (on en touche 3, dans l'ordre). */
export const IMAGES_CODE = [
    { id: "pomme", icone: "🍎", nom: "pomme" },
    { id: "ballon", icone: "⚽", nom: "ballon" },
    { id: "etoile", icone: "⭐", nom: "étoile" },
    { id: "poisson", icone: "🐟", nom: "poisson" },
    { id: "lune", icone: "🌙", nom: "lune" },
    { id: "voiture", icone: "🚗", nom: "voiture" },
] as const;
export type ImageCode = (typeof IMAGES_CODE)[number]["id"];

export interface EquipeEcole {
    id: string;
    animal: string;
    nom: string;
    couleur: string;
    eleve1: string;
    eleve2: string;
    code: [ImageCode, ImageCode, ImageCode];
    /** Projet du binôme (dans une classe « les deux projets »). */
    projet: "jardin" | "poubelle";
    /** Séances finies (exemple). */
    finies: number;
    /** Réussite moyenne aux quiz, en % (exemple). */
    quiz: number;
    /** Connectée cette semaine (exemple). */
    connectee: boolean;
}

export interface ClasseEcole {
    id: ClasseId;
    icone: string;
    age: string;
    projet: ProjetClasse;
    /** Séance du jour (débloquée par l'enseignant). */
    seance: number;
    equipes: EquipeEcole[];
}

const A = (animal: string, nom: string, couleur: string) => ({ animal, nom, couleur });
const ANIMAUX = [
    A("🦁", "Les Lions", "#F59E0B"), A("🐘", "Les Éléphants", "#64748B"), A("🦒", "Les Girafes", "#EAB308"),
    A("🐢", "Les Tortues", "#16A34A"), A("🦓", "Les Zèbres", "#334155"), A("🐬", "Les Dauphins", "#0EA5E9"),
    A("🦜", "Les Perroquets", "#DC2626"), A("🐆", "Les Guépards", "#CA8A04"),
];

const BINOMES: Record<ClasseId, [string, string][]> = {
    CM1: [["Awa", "Moussa"], ["Fatou", "Ibrahima"], ["Aminata", "Cheikh"], ["Khady", "Mamadou"], ["Ndeye", "Ousmane"], ["Mariama", "Abdou"], ["Astou", "Lamine"], ["Coumba", "Babacar"]],
    CE2: [["Aïda", "Modou"], ["Binta", "Pape"], ["Rokhaya", "Alioune"], ["Sokhna", "Serigne"], ["Maimouna", "Assane"], ["Dieynaba", "Omar"], ["Yacine", "Souleymane"], ["Adja", "Malick"]],
    CM2: [["Marième", "Bassirou"], ["Ramatoulaye", "Idrissa"], ["Ndèye Fatou", "Saliou"], ["Penda", "Aliou"], ["Seynabou", "El Hadji"], ["Oumou", "Daouda"], ["Khadija", "Youssou"], ["Nafi", "Ibou"]],
};

const ids = IMAGES_CODE.map((i) => i.id);
/** Code d'exemple : différent pour chaque équipe (les Lions de CM1 : 🍎 ⭐ 🌙). */
function codeExemple(c: number, e: number): [ImageCode, ImageCode, ImageCode] {
    if (c === 1 && e === 0) return ["pomme", "etoile", "lune"];
    const x = (c * 8 + e) * 7 + 3;
    return [ids[x % 6], ids[(x * 5 + 1) % 6], ids[(x * 11 + 4) % 6]];
}

const QUIZ = [67, 80, 93, 61, 74, 87, 55, 68];

function classeExemple(id: ClasseId, c: number, icone: string, age: string, projet: ProjetClasse, seance: number): ClasseEcole {
    return {
        id, icone, age, projet, seance,
        equipes: BINOMES[id].map(([eleve1, eleve2], e) => ({
            id: `${id.toLowerCase()}-${e + 1}`,
            ...ANIMAUX[e],
            eleve1, eleve2,
            code: codeExemple(c, e),
            projet: projet === "les-deux" ? (e % 2 ? "poubelle" : "jardin") : projet,
            // une équipe par classe a une séance de retard
            finies: e === 3 ? seance - 2 : seance - 1,
            quiz: QUIZ[(e + c * 3) % 8],
            connectee: !(c === 0 && e === 6),
        })),
    };
}

const CLASSES_EXEMPLE: ClasseEcole[] = [
    classeExemple("CE2", 0, "🐣", "8-9 ans", "les-deux", 3),
    classeExemple("CM1", 1, "🚀", "9-10 ans", "poubelle", 4),
    classeExemple("CM2", 2, "🌍", "10-11 ans", "jardin", 4),
];

// ─── État gardé dans le navigateur ──────────────────────────────────────────

interface EtatEcole {
    /** Séance du jour par classe (l'enseignant peut débloquer la suivante). */
    seances: Partial<Record<ClasseId, number>>;
    /** Missions validées : "<équipe>:<séance>". */
    validees: string[];
}

export type Session =
    | { role: "eleve"; classe: ClasseId; equipe: string }
    | { role: "enseignant"; nom: string; vueEleve?: boolean }
    | null;

const CLE_ECOLE = "neo:ge-ecole";
const CLE_SESSION = "neo:ge-session";

function lire<T>(cle: string, defaut: T): T {
    try { const v = localStorage.getItem(cle); return v ? (JSON.parse(v) as T) : defaut; } catch { return defaut; }
}

// Exemples de départ : 2 missions déjà validées en CM1 (comme la maquette)
let etat: EtatEcole = lire(CLE_ECOLE, { seances: {}, validees: ["cm1-1:4", "cm1-3:4"] });
let session: Session = lire<Session>(CLE_SESSION, null);
const abonnes = new Set<() => void>();
const prevenir = () => abonnes.forEach((f) => f());
const abonner = (f: () => void) => { abonnes.add(f); return () => { abonnes.delete(f); }; };

function sauver() {
    try {
        localStorage.setItem(CLE_ECOLE, JSON.stringify(etat));
        localStorage.setItem(CLE_SESSION, JSON.stringify(session));
    } catch { /* stockage plein ou interdit : on garde en mémoire */ }
    prevenir();
}

let classesCache: { etat: EtatEcole; classes: ClasseEcole[] } | null = null;
function classes(): ClasseEcole[] {
    if (classesCache?.etat === etat) return classesCache.classes;
    const c = CLASSES_EXEMPLE.map((cl) => {
        const s = etat.seances[cl.id] ?? cl.seance;
        const plus = s - cl.seance; // séances débloquées en plus par l'enseignant
        return { ...cl, seance: s, equipes: cl.equipes.map((e) => ({ ...e, finies: e.finies + plus })) };
    });
    classesCache = { etat, classes: c };
    return c;
}

export const useClasses = () => useSyncExternalStore(abonner, classes);
export const useSession = () => useSyncExternalStore(abonner, () => session);
export const useValidees = () => useSyncExternalStore(abonner, () => etat.validees);

export const trouverClasse = (id: ClasseId) => classes().find((c) => c.id === id)!;

/** Vérifie le code d'une équipe. */
export function codeJuste(classe: ClasseId, equipe: string, code: ImageCode[]): boolean {
    const e = trouverClasse(classe).equipes.find((x) => x.id === equipe);
    return !!e && code.length === 3 && code.every((c, i) => c === e.code[i]);
}

/** Connexion d'un binôme : il devient l'équipe de l'app (accueil, séances…). */
export function connecterEleve(classeId: ClasseId, equipeId: string) {
    const cl = trouverClasse(classeId);
    const e = cl.equipes.find((x) => x.id === equipeId)!;
    setEquipe({
        name: e.nom, eleve1: e.eleve1, eleve2: e.eleve2, classe: cl.id,
        projet: e.projet, seance: Math.min(12, e.finies + 1), enseignant: false, premiersPas: true,
    });
    session = { role: "eleve", classe: classeId, equipe: equipeId };
    sauver();
}

/** Compte enseignant d'exemple (maquette, pas une vraie protection). */
export const COMPTE_DEMO = { identifiant: "mme.sarr", motDePasse: "neo2026", nom: "Mme Sarr" };

export function connecterEnseignant(identifiant: string, motDePasse: string): boolean {
    if (identifiant.trim().toLowerCase() !== COMPTE_DEMO.identifiant || motDePasse !== COMPTE_DEMO.motDePasse) return false;
    session = { role: "enseignant", nom: COMPTE_DEMO.nom };
    sauver();
    return true;
}

/** « Vue élève » : l'enseignant voit l'app comme un enfant (mode enseignant de l'app). */
export function vueEleve(oui: boolean) {
    if (session?.role !== "enseignant") return;
    if (oui) setEquipe({ enseignant: true });
    session = { ...session, vueEleve: oui };
    sauver();
}

export function deconnecter() {
    session = null;
    sauver();
}

export function basculerValidation(equipe: string, seance: number) {
    const k = `${equipe}:${seance}`;
    etat = { ...etat, validees: etat.validees.includes(k) ? etat.validees.filter((x) => x !== k) : [...etat.validees, k] };
    sauver();
}

export function debloquerSuivante(classe: ClasseId) {
    const s = trouverClasse(classe).seance;
    if (s >= 12) return;
    etat = { ...etat, seances: { ...etat.seances, [classe]: s + 1 } };
    sauver();
}
