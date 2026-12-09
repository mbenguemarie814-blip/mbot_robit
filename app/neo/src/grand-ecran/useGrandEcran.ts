// ─── Grand écran ou téléphone ? ─────────────────────────────────────────────
// Grand écran = au moins 768 px de large ET au moins 600 px de haut :
// tablettes (dans les deux sens) et ordinateurs. Un téléphone tenu à
// l'horizontale (ex. 844 × 390) reste sur l'app téléphone.
// La valeur suit la rotation et le redimensionnement de la fenêtre.

import { useSyncExternalStore } from "react";

export const GRAND_ECRAN_QUERY = "(min-width: 768px) and (min-height: 600px)";

const mq = typeof window !== "undefined" ? window.matchMedia(GRAND_ECRAN_QUERY) : null;

function subscribe(cb: () => void) {
    mq?.addEventListener("change", cb);
    return () => mq?.removeEventListener("change", cb);
}

export function useGrandEcran(): boolean {
    return useSyncExternalStore(subscribe, () => mq?.matches ?? false, () => false);
}
