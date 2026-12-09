// ─── Étape 2 : Vidéo ────────────────────────────────────────────────────────
// Lecteur 16/9 avec sous-titres (CC) et 3 points « 👀 Regarde bien ».
// Si le JSON donne `video.url`, on lit la vraie vidéo (public/videos/), avec
// son image d'aperçu (`affiche`) et le fichier de sous-titres (`sousTitres`).
// Les sous-titres sont déjà incrustés dans l'image des vidéos : le .vtt est
// joint mais pas affiché d'office (sinon le texte serait en double).
// Sans url, une vidéo d'attente : Néo présente les 3 points, en sous-titres.

import { useEffect, useRef, useState } from "react";
import type { EtapeProps } from "../Lecteur";

const PAR_POINT = 5; // secondes par point dans la vidéo d'attente

export function Video({ projet }: EtapeProps) {
    const v = projet.video;
    return (
        <div className="@container flex min-h-0 flex-1">
            <div className="flex min-h-0 flex-1 items-start gap-6 @max-[640px]:flex-col @max-[640px]:items-stretch @max-[640px]:gap-3">
                <div className="w-[62%] shrink-0 @max-[640px]:w-full">
                    {v.url ? (
                        <VraieVideo url={v.url} sousTitres={v.sousTitres} affiche={v.affiche} titre={v.titre} />
                    ) : (
                        <VideoAttente titre={v.titre} points={v.aRegarder} />
                    )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2.5 @max-[640px]:gap-1.5">
                    <p className="m-0 text-[18px] font-black"><span aria-hidden="true">👀</span> Regarde bien&nbsp;:</p>
                    <ol className="m-0 flex list-none flex-col gap-2.5 p-0 @max-[640px]:gap-1.5">
                        {v.aRegarder.map((p, i) => (
                            <li key={p} className="flex items-center gap-3 rounded-2xl bg-[#EEF4FF] px-4 py-3 text-[16px] font-extrabold @max-[640px]:py-1.5 @max-[640px]:text-[15px]">
                                <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-[#2563EB] text-sm font-black text-white">{i + 1}</span>
                                {p}
                            </li>
                        ))}
                    </ol>
                    <p className="m-0 text-[13px] font-bold text-[#5B6F86]"><span aria-hidden="true">🔤</span> Sous-titres en français{v.url ? " dans la vidéo" : ""} · <span aria-hidden="true">🔊</span> Monte le son</p>
                </div>
            </div>
        </div>
    );
}

function VraieVideo({ url, sousTitres, affiche, titre }: { url: string; sousTitres?: string; affiche?: string; titre: string }) {
    const ref = useRef<HTMLVideoElement>(null);
    const [lancee, setLancee] = useState(false);
    const lancer = () => { setLancee(true); void ref.current?.play(); };
    return (
        <div className="relative overflow-hidden rounded-[24px] bg-black">
            <video
                ref={ref}
                src={url}
                poster={affiche}
                controls={lancee}
                playsInline
                preload="metadata"
                aria-label={`Vidéo : ${titre}`}
                onPlay={() => setLancee(true)}
                className="block aspect-video w-full"
            >
                {sousTitres && <track kind="captions" srcLang="fr" label="Français" src={sousTitres} />}
            </video>
            {!lancee && (
                <button
                    onClick={lancer}
                    aria-label={`Lire la vidéo « ${titre} »`}
                    className="ge-btn absolute bottom-[8%] left-[5%] grid size-[clamp(56px,9dvh,74px)] place-items-center rounded-full bg-[#FACC15] text-[#3A2400] shadow-[0_6px_0_#D9A400]"
                >
                    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
                </button>
            )}
        </div>
    );
}

function VideoAttente({ titre, points }: { titre: string; points: string[] }) {
    const total = points.length * PAR_POINT;
    const [t, setT] = useState(0);
    const [lecture, setLecture] = useState(false);
    const [cc, setCc] = useState(true);
    const debut = useRef(0);

    useEffect(() => {
        if (!lecture) return;
        debut.current = performance.now() - t * 1000;
        const id = setInterval(() => {
            const s = (performance.now() - debut.current) / 1000;
            if (s >= total) { setT(total); setLecture(false); } else setT(s);
        }, 200);
        return () => clearInterval(id);
    }, [lecture]);

    const jouer = () => { if (t >= total) setT(0); setLecture((l) => !l); };
    const sousTitre = t > 0 && t < total ? points[Math.min(points.length - 1, Math.floor(t / PAR_POINT))] : null;
    const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

    return (
        <figure className="relative m-0 aspect-video w-full overflow-hidden rounded-[24px] bg-gradient-to-br from-[#0E7490] to-[#2563EB] text-white">
            <figcaption className="absolute left-6 top-5 text-[clamp(18px,2.8dvh,24px)] font-black">{titre}</figcaption>
            <img src="/assets/grand-ecran/neo-presente.png" alt="" className={`absolute bottom-0 right-[8%] h-[88%] object-contain ${lecture ? "ge-flotte" : ""}`} />
            {!lecture && t === 0 && (
                <span className="absolute left-6 top-[22%] rounded-full bg-white/15 px-3 py-1 text-[12.5px] font-extrabold">Vidéo d'attente · la vraie vidéo arrive bientôt</span>
            )}
            <button
                onClick={jouer}
                aria-label={lecture ? "Mettre en pause" : t >= total ? "Revoir la vidéo" : "Lire la vidéo"}
                className="ge-btn absolute bottom-[22%] left-6 grid size-[clamp(56px,9dvh,74px)] place-items-center rounded-full bg-[#FACC15] text-[#3A2400] shadow-[0_6px_0_#D9A400]"
            >
                {lecture ? (
                    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /></svg>
                ) : (
                    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
                )}
            </button>
            {cc && sousTitre && (
                <p aria-live="polite" className="absolute bottom-[17%] left-1/2 m-0 max-w-[80%] -translate-x-1/2 rounded-xl bg-black/70 px-4 py-2 text-center text-[clamp(15px,2.2dvh,19px)] font-extrabold">{sousTitre}</p>
            )}
            <div className="absolute inset-x-0 bottom-0 flex h-[12%] min-h-10 items-center gap-3 bg-black/35 px-4">
                <span className="text-[13px] font-black tabular-nums">{mmss(t)} / {mmss(total)}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/30">
                    <div className="h-full rounded-full bg-white" style={{ width: `${(t / total) * 100}%` }} />
                </div>
                <button
                    onClick={() => setCc((c) => !c)}
                    aria-pressed={cc}
                    aria-label="Sous-titres"
                    className={`grid h-11 min-w-11 place-items-center rounded-lg px-2 text-[13px] font-black ${cc ? "text-[#1B3A5C]" : "text-white"}`}
                >
                    <span className={`rounded-md px-1.5 py-0.5 ${cc ? "bg-white" : "border border-white/70"}`}>CC</span>
                </button>
            </div>
        </figure>
    );
}
