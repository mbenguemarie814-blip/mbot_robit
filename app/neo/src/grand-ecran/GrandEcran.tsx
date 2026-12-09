// ─── Cadre de la version grand écran (tablette et ordinateur) ───────────────
// Tient sur un seul écran (100dvh), jamais de défilement de la page.
// En-tête fin (76 px) en haut, contenu en dessous, décor derrière.

import type { ReactNode } from "react";
import type { Route } from "@/lib/router";
import { EnTete } from "./EnTete";
import { AccueilGE } from "./Accueil";
import { Decor } from "./Decor";
import { PageApprendre } from "./apprendre/PageApprendre";
import { Lecteur } from "./lecteur/Lecteur";
import { ETAPES, seanceGE, type EtapeId } from "./donnees/seances";
import { useEquipe } from "@/lib/store";
import { Connexion } from "./connexion/Connexion";
import { EspaceEnseignant } from "./connexion/EspaceEnseignant";
import { useSession, vueEleve } from "./connexion/ecole";

/** #/apprendre/<séance>/<étape> : les parties après « apprendre » (l'app téléphone les ignore). */
function sousAdresse(): { n?: number; etape?: string } {
    const [, n, etape] = window.location.hash.replace(/^#\/?/, "").split("/");
    const num = Number(n);
    return { n: Number.isInteger(num) && num >= 1 && num <= 12 ? num : undefined, etape: etape || undefined };
}

/** Pages téléphone affichées sur toute la largeur du cadre. */
const PLEINE_LARGEUR = new Set<Route["page"]>(["coder", "controler"]);

export function GrandEcran({ route, page }: { route: Route; page: ReactNode }) {
    const session = useSession();
    // Personne de connecté : la page de connexion (élève ou enseignant)
    if (!session) return <Connexion />;
    // Enseignant : son espace, sauf en « Vue élève »
    if (session.role === "enseignant" && !session.vueEleve) return <EspaceEnseignant />;
    return (
        <div className="ge-root relative flex h-dvh flex-col overflow-hidden">
            <Decor />
            {session.role === "enseignant" && (
                <div role="status" className="relative z-30 flex h-9 shrink-0 items-center justify-center gap-3 bg-[#F97316] text-[14px] font-black text-white">
                    <span><span aria-hidden="true">👀</span> Vue élève : vous voyez l'app comme un enfant.</span>
                    <button onClick={() => vueEleve(false)} className="h-7 rounded-full bg-white px-3 text-[13.5px] font-black text-[#C2410C]">
                        ← Retour à l'espace enseignant
                    </button>
                </div>
            )}
            <EnTete route={route} />
            <main className="relative z-10 min-h-0 flex-1 px-6 lg:px-12">
                {route.page === "accueil" ? (
                    <AccueilGE />
                ) : route.page === "apprendre" ? (
                    <RouteApprendre />
                ) : (
                    // En attendant leur version grand écran : la page téléphone,
                    // inchangée, au centre dans un cadre arrondi. Coder et
                    // Contrôler prennent toute la largeur (ils sont faits pour
                    // l'horizontale) ; les autres pages restent étroites.
                    // Le cadre défile à l'intérieur si besoin, jamais la page.
                    <div
                        className={`ge-cadre mx-auto h-[calc(100%-24px)] overflow-auto rounded-[32px] bg-[#F6F9FD] shadow-[0_10px_30px_-12px_rgb(27_58_92/0.25)] ${PLEINE_LARGEUR.has(route.page) ? "w-full" : "max-w-3xl"}`}
                    >
                        {page}
                    </div>
                )}
            </main>
        </div>
    );
}

/** Page Apprendre, ou lecteur de séance si l'adresse donne une étape
 *  (seulement pour une séance écrite dans le JSON et déjà ouverte). */
function RouteApprendre() {
    const equipe = useEquipe();
    const { n, etape } = sousAdresse();
    const seance = n ? seanceGE(n) : undefined;
    const ok = seance?.contenu && seance.n <= equipe.seance && ETAPES.some((e) => e.id === etape);
    if (seance?.contenu && ok) return <Lecteur seance={seance} etape={etape as EtapeId} contenu={seance.contenu} />;
    return <PageApprendre n={n} />;
}
