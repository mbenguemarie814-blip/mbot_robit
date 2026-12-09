// ─── Cadre de la version grand écran (tablette et ordinateur) ───────────────
// Tient sur un seul écran (100dvh), jamais de défilement de la page.
// En-tête fin (76 px) en haut, contenu en dessous, décor derrière.

import type { ReactNode } from "react";
import type { Route } from "@/lib/router";
import { EnTete } from "./EnTete";
import { AccueilGE } from "./Accueil";
import { Decor } from "./Decor";

export function GrandEcran({ route, page }: { route: Route; page: ReactNode }) {
    return (
        <div className="ge-root relative flex h-dvh flex-col overflow-hidden">
            <Decor />
            <EnTete route={route} />
            <main className="relative z-10 min-h-0 flex-1 px-6 lg:px-12">
                {route.page === "accueil" ? (
                    <AccueilGE />
                ) : (
                    // Étape 6 : la page téléphone, au centre, dans un cadre arrondi
                    <div className="mx-auto mb-6 h-[calc(100%-24px)] max-w-3xl overflow-auto rounded-[32px] bg-white/60 shadow-[0_10px_30px_-12px_rgb(27_58_92/0.25)]">
                        {page}
                    </div>
                )}
            </main>
        </div>
    );
}
