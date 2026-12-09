// ─── Lire un texte à voix haute (synthèse vocale du navigateur, en français) ──
// Rien ne part sur internet : c'est la voix de l'appareil.

export const peutParler = () => typeof window !== "undefined" && "speechSynthesis" in window;

export function parler(texte: string) {
    if (!peutParler()) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(texte);
    u.lang = "fr-FR";
    u.rate = 0.9;
    const voix = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith("fr"));
    if (voix) u.voice = voix;
    synth.speak(u);
}
