// ─── Coder et Contrôler se tiennent à l'horizontale ─────────────────────────
// Sur téléphone, on passe en plein écran et on bloque l'écran à l'horizontale,
// même si la rotation automatique du téléphone est désactivée.
// Le navigateur ne l'autorise qu'après un toucher : on le fait au moment où
// l'élève touche la tuile (voir go() dans router.ts), ou avec le bouton de
// <LandscapeGate>.

/** Pages qui se tiennent à l'horizontale. */
export const LANDSCAPE_PAGES = new Set(["coder", "controler"]);

/** Téléphone ou petite tablette tactile (pas un ordinateur). */
export function isPhone(): boolean {
    // Une petite tablette (ex. iPad mini) affichée en version grand écran
    // (≥ 768 × 600, voir grand-ecran/useGrandEcran.ts) n'est pas un téléphone :
    // pas de plein écran forcé ni d'écran « passe à l'horizontale ».
    if (window.matchMedia("(min-width: 768px) and (min-height: 600px)").matches) return false;
    return window.matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 820;
}

/** Le plein écran a-t-il été demandé par nous (et pas par le bouton ⛶) ? */
let ourFullscreen = false;

type LockableOrientation = ScreenOrientation & { lock?: (o: string) => Promise<void>; unlock?: () => void };

export async function enterLandscape(): Promise<boolean> {
    if (!isPhone()) return false;
    try {
        if (!document.fullscreenElement && document.fullscreenEnabled) {
            await document.documentElement.requestFullscreen({ navigationUI: "hide" });
            ourFullscreen = true;
        }
        await (screen.orientation as LockableOrientation).lock?.("landscape");
        return true;
    } catch {
        return false; // iPhone, ou refusé : la page propose de tourner le téléphone
    }
}

export async function leaveLandscape() {
    try {
        (screen.orientation as LockableOrientation).unlock?.();
        if (ourFullscreen && document.fullscreenElement) await document.exitFullscreen();
    } catch { /* rien à faire */ }
    ourFullscreen = false;
}
