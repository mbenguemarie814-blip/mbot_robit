// ─── Cadre de la version grand écran (tablette et ordinateur) ───────────────
// Tient sur un seul écran (100dvh), jamais de défilement de la page.
// En-tête fin (76 px) en haut, contenu en dessous, décor derrière.

import type { ReactNode } from "react";
import type { Route } from "@/lib/router";
import { EnTete } from "./EnTete";
import { AccueilGE } from "./Accueil";
import { Decor } from "./Decor";
import { LecteurBientot, PageApprendre } from "./apprendre/PageApprendre";

/** #/apprendre/<séance>/<étape> : les parties après « apprendre » (l'app téléphone les ignore). */
function sousAdresse(): { n?: number; etape?: string } {
    const [, n, etape] = window.location.hash.replace(/^#\/?/, "").split("/");
    const num = Number(n);
    return { n: Number.isInteger(num) && num >= 1 && num <= 12 ? num : undefined, etape: etape || undefined };
}

/** Pages téléphone affichées sur toute la largeur du cadre. */
const PLEINE_LARGEUR = new Set<Route["page"]>(["coder", "controler"]);

export function GrandEcran({ route, page }: { route: Route; page: ReactNode }) {
    return (
        <div className="ge-root relative flex h-dvh flex-col overflow-hidden">
            <Decor />
            <EnTete route={route} />
            <main className="relative z-10 min-h-0 flex-1 px-6 lg:px-12">
                {route.page === "accueil" ? (
                    <AccueilGE />
                ) : route.page === "apprendre" ? (
                    (() => {
                        const { n, etape } = sousAdresse();
                        return n && etape ? <LecteurBientot n={n} etape={etape} /> : <PageApprendre n={n} />;
                    })()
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
