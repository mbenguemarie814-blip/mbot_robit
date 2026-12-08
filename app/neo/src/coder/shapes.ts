// ─── Contour des blocs, comme Scratch ───────────────────────────────────────
// Chaque bloc est dessiné en UNE seule forme SVG (un seul chemin, un seul
// contour), calculée d'après la taille réelle de son contenu.
// Mesures de la maquette Néo :
//   encoche (en creux) et ergot (en bosse) : marche de 4 px de profondeur,
//   pente de 8 à 12 px, fond de 12 à 24 px, remontée jusqu'à 28 px ;
//   coins arrondis 4 px ; bras d'un C 16 px ; chapeau : bosse de 14 px sur 78 px.

export const NOTCH_DEPTH = 4;
export const ARM = 16;
export const HAT_BUMP = 14;
export const C_MIN_W = 120;
const R = 4;

/** Bord du haut, de gauche à droite, avec l'encoche (en creux) à la position x0. */
const topEdge = (x0: number, y: number, to: number) =>
    `L ${x0 + 8} ${y} L ${x0 + 12} ${y + NOTCH_DEPTH} L ${x0 + 24} ${y + NOTCH_DEPTH} L ${x0 + 28} ${y} L ${to} ${y}`;

/** Bord du bas, de droite à gauche, avec l'ergot (en bosse) à la position x0. */
const bottomEdge = (x0: number, y: number, to: number) =>
    `L ${x0 + 28} ${y} L ${x0 + 24} ${y + NOTCH_DEPTH} L ${x0 + 12} ${y + NOTCH_DEPTH} L ${x0 + 8} ${y} L ${to} ${y}`;

/** Bloc empilable (ou « cap » sans ergot en bas). */
export function stackPath(w: number, h: number, { bottom = true } = {}): string {
    return [
        `M 0 ${R} Q 0 0 ${R} 0`,
        topEdge(0, 0, w - R),
        `Q ${w} 0 ${w} ${R} L ${w} ${h - R} Q ${w} ${h} ${w - R} ${h}`,
        bottom ? bottomEdge(0, h, R) : `L ${R} ${h}`,
        `Q 0 ${h} 0 ${h - R} Z`,
    ].join(" ");
}

/** Chapeau : bosse arrondie en haut à gauche, pas d'encoche, ergot en bas. */
export function hatPath(w: number, h: number): string {
    const b = HAT_BUMP;
    return [
        `M 0 ${b} C 20 ${-b * 0.3} 58 ${-b * 0.3} 78 ${b}`,
        `L ${w - R} ${b} Q ${w} ${b} ${w} ${b + R} L ${w} ${h - R} Q ${w} ${h} ${w - R} ${h}`,
        bottomEdge(0, h, R),
        `Q 0 ${h} 0 ${h - R} Z`,
    ].join(" ");
}

/**
 * Bloc en C, d'une seule pièce. `bars` : les barres pleines de haut en bas
 * (haut, « sinon »…, bas) avec leur position ; entre deux barres, une bouche.
 */
export function cPath(w: number, bars: { y: number; h: number }[], { bottom = true } = {}): string {
    const parts: string[] = [`M 0 ${R} Q 0 0 ${R} 0`, topEdge(0, 0, w - R), `Q ${w} 0 ${w} ${R}`];
    // Côté droit : on descend barre par barre, en rentrant dans chaque bouche
    bars.forEach((bar, i) => {
        const end = bar.y + bar.h;
        const last = i === bars.length - 1;
        if (i > 0) parts.push(`L ${w - R} ${bar.y} Q ${w} ${bar.y} ${w} ${bar.y + R}`);
        if (last) {
            parts.push(`L ${w} ${end - R} Q ${w} ${end} ${w - R} ${end}`);
            parts.push(bottom ? bottomEdge(0, end, R) : `L ${R} ${end}`);
            parts.push(`Q 0 ${end} 0 ${end - R}`);
        } else {
            // Bas de la barre → ergot dans la bouche, à 16 px du bord
            const next = bars[i + 1].y;
            parts.push(`L ${w} ${end - R} Q ${w} ${end} ${w - R} ${end}`);
            parts.push(bottomEdge(ARM, end, ARM + R));
            parts.push(`Q ${ARM} ${end} ${ARM} ${end + R}`);
            // Le bras gauche de la bouche, puis l'encoche en bas de la bouche
            parts.push(`L ${ARM} ${next - R} Q ${ARM} ${next} ${ARM + R} ${next}`);
            parts.push(topEdge(ARM, next, w - R));
        }
    });
    parts.push("Z");
    return parts.join(" ");
}

/** Contour un peu plus foncé que le remplissage. */
export const strokeOf = (color: string) => `color-mix(in srgb, ${color} 78%, black)`;
