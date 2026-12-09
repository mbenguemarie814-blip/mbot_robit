// ─── Ouvrir le projet Scratch d'une séance (page Coder existante) ───────────
// - kit Scratch déjà dans l'app (séances 2 à 4) → on l'ouvre ;
// - mission « Dans Scratch » sans kit → projet vide au nom de la mission
//   (toujours le même : on le retrouve en revenant) ;
// - autre outil (carte, schéma…) → pas encore disponible (null).

import { blankProject } from "@/data/projects";
import { saveProject, useProjects } from "@/lib/store";
import type { SeanceGE, Theme } from "./donnees/seances";
import { aller } from "./navigation";

export type OuvrirProjet = (() => void) | null;

export function useOuvrirProjet(seance: SeanceGE, theme: Theme): OuvrirProjet {
    const projects = useProjects();
    const kit = seance.kits[theme];
    if (kit) return () => aller({ page: "coder", id: kit });
    const mission = seance.contenu?.projets[theme].mission;
    if (!mission || !/scratch/i.test(mission.outil)) return null;
    const id = `seance${seance.n}-${theme}`;
    return () => {
        if (!projects[id]) saveProject(blankProject(id, mission.titre));
        aller({ page: "coder", id });
    };
}
