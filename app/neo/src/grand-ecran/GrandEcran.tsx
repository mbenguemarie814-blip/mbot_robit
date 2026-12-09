// ─── Cadre de la version grand écran (tablette et ordinateur) ───────────────
// Tient sur un seul écran (100dvh), jamais de défilement de la page.
// En-tête fin (76 px) en haut, contenu en dessous.
// L'accueil (partie centrale et cartes) vient aux étapes 3 et 4.

import type { ReactNode } from "react";
import type { Route } from "@/lib/router";
import { EnTete } from "./EnTete";

export function GrandEcran({ route, page }: { route: Route; page: ReactNode }) {
    return (
        <div className="ge-root flex h-dvh flex-col overflow-hidden">
            <EnTete route={route} />
            <main className="min-h-0 flex-1 px-6 pb-6 lg:px-12">
                {route.page === "accueil" ? (
                    // Étapes 3 et 4 : partie centrale et 4 cartes
                    <div className="h-full rounded-[32px] border-2 border-dashed border-[#1B3A5C]/15" />
                ) : (
                    // Étape 6 : la page téléphone, au centre, dans un cadre arrondi
                    <div className="mx-auto h-full max-w-3xl overflow-auto rounded-[32px] bg-white/60 shadow-[0_10px_30px_-12px_rgb(27_58_92/0.25)]">
                        {page}
                    </div>
                )}
            </main>
        </div>
    );
}
