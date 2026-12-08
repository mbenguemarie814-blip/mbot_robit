// ─── Mémoire de l'app (dans le navigateur, localStorage) ────────────────────
// Rien ne part sur internet : l'équipe, la séance et les projets restent sur
// l'ordinateur ou la tablette.

import { useSyncExternalStore } from "react";
import type { Project } from "@/coder/model";
import { blankProject, projectFromTemplate, templateById } from "@/data/projects";
import { uid } from "@/coder/model";
import { seance } from "@/data/seances";

export interface Equipe {
    name: string;
    /** Séance en cours (1-12). */
    seance: number;
    /** Mode enseignant : voir les corrections, changer de séance. */
    enseignant: boolean;
    /** Le binôme (page Commencer). */
    eleve1?: string;
    eleve2?: string;
    classe?: "CE2" | "CM1" | "CM2";
    projet?: "jardin" | "poubelle";
    /** Badge « Premiers pas » gagné à la fin de Commencer. */
    premiersPas?: boolean;
}

const KEY_EQUIPE = "neo:equipe";
const KEY_PROJECTS = "neo:projects";

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
};

function read<T>(key: string, fallback: T): T {
    try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
        return fallback;
    }
}

let equipe: Equipe = read(KEY_EQUIPE, { name: "", seance: 4, enseignant: false });
let projects: Record<string, Project> = read(KEY_PROJECTS, {});

export function setEquipe(patch: Partial<Equipe>) {
    equipe = { ...equipe, ...patch };
    localStorage.setItem(KEY_EQUIPE, JSON.stringify(equipe));
    emit();
}

export const useEquipe = () => useSyncExternalStore(subscribe, () => equipe);
export const useProjects = () => useSyncExternalStore(subscribe, () => projects);

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function persistProjects() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
        try {
            localStorage.setItem(KEY_PROJECTS, JSON.stringify(projects));
        } catch (e) {
            console.error("[neo] sauvegarde impossible", e);
        }
    }, 300);
}

export function saveProject(p: Project) {
    projects = { ...projects, [p.id]: { ...p, updatedAt: Date.now() } };
    persistProjects();
    emit();
}

export function deleteProject(id: string) {
    const next = { ...projects };
    delete next[id];
    projects = next;
    persistProjects();
    emit();
}

/** Le projet enregistré, ou un nouveau tiré du kit de la séance. */
export function getOrCreateProject(id: string): Project | null {
    if (projects[id]) return projects[id];
    const t = templateById(id);
    return t ? projectFromTemplate(t, false) : null;
}

const KEY_LAST = "neo:dernier-projet";

/** Retient le projet ouvert dans Coder, pour y revenir depuis l'accueil. */
export function rememberLastProject(id: string) {
    localStorage.setItem(KEY_LAST, id);
}

/**
 * Le projet à ouvrir quand on touche « Coder » sur l'accueil : le dernier
 * ouvert, sinon le projet de la séance en cours, sinon un projet vide.
 */
export function coderStartId(): string {
    const last = localStorage.getItem(KEY_LAST);
    if (last && (projects[last] || templateById(last))) return last;
    const s = seance(equipe.seance);
    const id = s.poubelle.project ?? s.jardin.project;
    if (id && templateById(id)) return id;
    return newBlankProject().id;
}

export function newBlankProject(): Project {
    const n = Object.values(projects).filter((p) => p.theme === "libre").length + 1;
    const p = blankProject(`libre-${uid()}`, `Mon projet ${n}`);
    saveProject(p);
    return p;
}

export function resetAll() {
    localStorage.removeItem(KEY_PROJECTS);
    projects = {};
    emit();
}
