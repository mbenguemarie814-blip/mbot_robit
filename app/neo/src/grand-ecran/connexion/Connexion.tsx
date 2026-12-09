// ─── Connexion (grand écran) ────────────────────────────────────────────────
// Élève : Ma classe → Mon équipe → Mon code (3 images parmi 6), sans clavier.
// Enseignant : identifiant et mot de passe (compte d'exemple, voir ecole.ts).
// Tient sur un seul écran ; Néo guide dans sa bulle.

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
    COMPTE_DEMO, IMAGES_CODE, codeJuste, connecterEleve, connecterEnseignant, useClasses,
    type ClasseEcole, type ClasseId, type EquipeEcole, type ImageCode,
} from "./ecole";
import { aller } from "../navigation";
import { Decor } from "../Decor";

type Etape = 1 | 2 | 3;

const COULEUR_CLASSE: Record<ClasseId, { fond: string; texte: string }> = {
    CE2: { fond: "#FFF6D6", texte: "#B45309" },
    CM1: { fond: "#DFEBFF", texte: "#1D4ED8" },
    CM2: { fond: "#DEF8E8", texte: "#15803D" },
};

const PROJET: Record<ClasseEcole["projet"], string> = {
    "les-deux": "🌱🗑️ Les deux projets",
    poubelle: "🗑️ Poubelle intelligente",
    jardin: "🌱 Jardin intelligent",
};

export function Connexion() {
    const [role, setRole] = useState<"eleve" | "enseignant">("eleve");
    const [etape, setEtape] = useState<Etape>(1);
    const [classe, setClasse] = useState<ClasseId | null>(null);
    const [equipe, setEquipe] = useState<string | null>(null);
    const [bulle, setBulle] = useState<string | null>(null);
    const classes = useClasses();
    const cl = classes.find((c) => c.id === classe);
    const eq = cl?.equipes.find((e) => e.id === equipe);

    const BULLES: Record<Etape, string> = {
        1: "Salut ! Dans quelle classe es-tu ?",
        2: "Super ! Quelle est ton équipe ?",
        3: "Touche tes 3 images secrètes !",
    };
    const texteBulle = role === "enseignant" ? "Bonjour ! Prêt à préparer la prochaine aventure ?" : bulle ?? BULLES[etape];

    return (
        <div className="ge-root ge-connexion relative flex h-dvh flex-col overflow-hidden">
            <Decor />
            <header className="relative z-10 flex h-[76px] shrink-0 items-center justify-between gap-4 px-6 lg:px-12">
                <div className="flex items-center gap-2.5">
                    <img src="/assets/grand-ecran/neo-tete.png" alt="" className="size-[50px] rounded-full bg-white object-contain p-1 shadow-[0_6px_14px_rgb(27_58_92/0.1)]" />
                    <span className="flex flex-col leading-none">
                        <span className="text-[12.5px] font-extrabold text-[#4A6480]">Les Aventures de</span>
                        <span className="text-[22px] font-black text-[#16803D]">Néo</span>
                    </span>
                </div>
                <div role="group" aria-label="Qui se connecte ?" className="flex items-center gap-1 rounded-full bg-white p-1.5 shadow-[0_8px_20px_rgb(27_58_92/0.08)]">
                    <button onClick={() => setRole("eleve")} aria-pressed={role === "eleve"} className={`h-11 whitespace-nowrap rounded-full px-5 text-[15.5px] font-black ${role === "eleve" ? "bg-[#16803D] text-white" : "text-[#1B3A5C] hover:bg-[#F3F6FA]"}`}>
                        <span aria-hidden="true">🎒</span> Je suis élève
                    </button>
                    <button onClick={() => setRole("enseignant")} aria-pressed={role === "enseignant"} className={`h-11 whitespace-nowrap rounded-full px-5 text-[15.5px] font-black ${role === "enseignant" ? "bg-[#F97316] text-white" : "text-[#1B3A5C] hover:bg-[#F3F6FA]"}`}>
                        <span aria-hidden="true">🎓</span> Je suis enseignant
                    </button>
                </div>
            </header>

            <main className="relative z-10 flex min-h-0 flex-1 gap-[clamp(20px,3vw,48px)] px-6 pb-[clamp(16px,3dvh,34px)] pt-2 lg:px-12">
                <Scene bulle={texteBulle} />
                <section className="ge-connexion-carte flex min-w-0 flex-1 flex-col rounded-[36px] bg-white p-[clamp(20px,2.6vw,36px)] shadow-[0_14px_30px_rgb(27_58_92/0.10)]">
                    <p className="ge-connexion-bulle-mobile m-0 mb-3 hidden items-center gap-2.5 text-[16px] font-extrabold text-[#16803D]">
                        <img src="/assets/grand-ecran/neo-tete.png" alt="" className="size-10 object-contain" /> {texteBulle}
                    </p>
                    {role === "enseignant" ? (
                        <FormEnseignant />
                    ) : (
                        <>
                            <Etapes etape={etape} onRevenir={(e) => { setEtape(e); setBulle(null); if (e < 3) setEquipe(null); if (e < 2) setClasse(null); }} />
                            {etape === 1 && (
                                <ChoixClasse classes={classes} onChoisir={(c) => { setClasse(c); setEtape(2); setBulle(null); }} />
                            )}
                            {etape === 2 && cl && (
                                <ChoixEquipe classe={cl} onChoisir={(e) => { setEquipe(e); setEtape(3); setBulle(null); }} />
                            )}
                            {etape === 3 && cl && eq && (
                                <Code classe={cl} equipe={eq} onBulle={setBulle} />
                            )}
                        </>
                    )}
                </section>
            </main>
        </div>
    );
}

/** Photo de la classe, Néo et sa bulle (cachée sur tablette debout). */
function Scene({ bulle }: { bulle: string }) {
    return (
        <div className="ge-connexion-scene relative w-[34%] max-w-[480px] shrink-0">
            <div className="absolute inset-x-0 top-[2%] h-[78%] -rotate-2 overflow-hidden rounded-[36px] border-[8px] border-white shadow-[0_24px_44px_rgb(27_58_92/0.18)]">
                <img src="/assets/grand-ecran/photo-classe.jpg" alt="Des élèves travaillent sur les ordinateurs de la classe" className="size-full object-cover object-[50%_45%]" />
            </div>
            <p aria-live="polite" className="absolute right-[-6%] top-[38%] z-10 m-0 max-w-[62%] rounded-[18px] bg-white px-4 py-3 text-[clamp(14px,1.9dvh,16px)] font-extrabold text-[#16803D] shadow-[0_10px_24px_rgb(27_58_92/0.14)]">
                {bulle}
            </p>
            <img src="/assets/grand-ecran/neo-presente.png" alt="" className="ge-flotte absolute bottom-0 right-[-4%] z-10 h-[44%] object-contain drop-shadow-[0_16px_18px_rgb(27_58_92/0.22)]" />
        </div>
    );
}

/** Les 3 étapes : en cours en bleu, finie en vert avec ✓ (touchable pour revenir). */
function Etapes({ etape, onRevenir }: { etape: Etape; onRevenir: (e: Etape) => void }) {
    const noms: Record<Etape, string> = { 1: "Ma classe", 2: "Mon équipe", 3: "Mon code" };
    return (
        <ol aria-label="Les étapes de la connexion" className="m-0 flex list-none items-center gap-3 p-0">
            {([1, 2, 3] as Etape[]).map((n) => {
                const finie = n < etape, active = n === etape;
                const contenu = (
                    <>
                        <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-full text-[15px] font-black ${finie ? "bg-[#16803D] text-white" : active ? "bg-[#2563EB] text-white ring-4 ring-[#2563EB]/20" : "bg-[#EEF2F7] text-[#8A9AB0]"}`}>
                            {finie ? "✓" : n}
                        </span>
                        <span className={`whitespace-nowrap text-[16px] font-black ${finie ? "text-[#16803D]" : active ? "text-[#1B3A5C]" : "text-[#8A9AB0]"}`}>{noms[n]}</span>
                        {finie && <span className="sr-only"> (faite, toucher pour revenir)</span>}
                    </>
                );
                return (
                    <li key={n} className="flex flex-1 items-center gap-3 last:flex-none" aria-current={active ? "step" : undefined}>
                        {finie ? (
                            <button onClick={() => onRevenir(n)} className="flex min-h-11 items-center gap-2 rounded-full pr-2 hover:bg-[#F3F6FA]">{contenu}</button>
                        ) : (
                            <span className="flex min-h-11 items-center gap-2">{contenu}</span>
                        )}
                        {n < 3 && <span aria-hidden="true" className={`h-[3px] flex-1 rounded-full ${finie ? "bg-[#16803D]" : "bg-[#E2E9F2]"}`} />}
                    </li>
                );
            })}
        </ol>
    );
}

function Titre({ icone, children, suite }: { icone: string; children: ReactNode; suite?: ReactNode }) {
    return (
        <h1 className="m-0 mb-[clamp(12px,2.4dvh,24px)] mt-[clamp(12px,2.4dvh,26px)] flex flex-wrap items-baseline gap-x-3 text-[clamp(26px,4.2dvh,36px)] font-black leading-tight">
            <span><span aria-hidden="true">{icone}</span> {children}</span>
            {suite && <span className="text-[16px] font-extrabold text-[#5B6F86]">{suite}</span>}
        </h1>
    );
}

// ─── Étape 1 : la classe ────────────────────────────────────────────────────

function ChoixClasse({ classes, onChoisir }: { classes: ClasseEcole[]; onChoisir: (c: ClasseId) => void }) {
    return (
        <>
            <Titre icone="🏫">Choisis ta classe</Titre>
            <ul className="m-0 grid min-h-0 flex-1 list-none grid-cols-3 gap-[clamp(10px,1.4vw,20px)] p-0">
                {classes.map((c) => (
                    <li key={c.id} className="min-h-0">
                        <button
                            onClick={() => onChoisir(c.id)}
                            className="ge-carte flex size-full flex-col items-center justify-center gap-1.5 rounded-[30px] p-3 text-center"
                            style={{ background: COULEUR_CLASSE[c.id].fond, color: COULEUR_CLASSE[c.id].texte }}
                        >
                            <span aria-hidden="true" className="text-[clamp(48px,9dvh,80px)] leading-none">{c.icone}</span>
                            <span className="text-[clamp(32px,5.6dvh,48px)] font-black leading-tight">{c.id}</span>
                            <span className="text-[16px] font-extrabold">Cycle 3 · {c.age}</span>
                            <span className="rounded-full bg-white px-3 py-1 text-[14.5px] font-extrabold">{PROJET[c.projet]}</span>
                            <span className="text-[14.5px] font-extrabold opacity-80">{c.equipes.length} équipes · {c.equipes.length * 2} élèves</span>
                        </button>
                    </li>
                ))}
            </ul>
        </>
    );
}

// ─── Étape 2 : l'équipe ─────────────────────────────────────────────────────

function Pastille({ e, taille = "md" }: { e: EquipeEcole; taille?: "md" | "lg" }) {
    return (
        <span
            aria-hidden="true"
            className={`grid shrink-0 place-items-center rounded-full border-[3px] bg-white ${taille === "lg" ? "size-[clamp(60px,9dvh,80px)] text-[clamp(30px,4.6dvh,42px)]" : "size-[clamp(50px,7.6dvh,72px)] text-[clamp(26px,4dvh,38px)]"}`}
            style={{ borderColor: e.couleur, background: `color-mix(in srgb, ${e.couleur} 12%, white)` }}
        >
            {e.animal}
        </span>
    );
}

function ChoixEquipe({ classe, onChoisir }: { classe: ClasseEcole; onChoisir: (id: string) => void }) {
    return (
        <>
            <Titre icone="🧑‍🤝‍🧑" suite={`Classe ${classe.id} · ${PROJET[classe.projet]}`}>Trouve ton équipe</Titre>
            <ul className="m-0 grid list-none grid-cols-4 gap-[clamp(10px,1.2vw,16px)] p-0 max-lg:grid-cols-3">
                {classe.equipes.map((e) => (
                    <li key={e.id}>
                        <button onClick={() => onChoisir(e.id)} className="ge-carte flex w-full flex-col items-center gap-1.5 rounded-[24px] border-[3px] border-[#E2E9F2] bg-white px-2 py-[clamp(10px,1.8dvh,18px)] text-center hover:border-[#93B4F5]">
                            <Pastille e={e} />
                            <span className="text-[clamp(15px,2.1dvh,17px)] font-black">{e.nom}</span>
                            <span className="text-[13.5px] font-extrabold text-[#5B6F86]">{e.eleve1} & {e.eleve2}</span>
                        </button>
                    </li>
                ))}
            </ul>
        </>
    );
}

// ─── Étape 3 : le code en images ────────────────────────────────────────────

function Code({ classe, equipe, onBulle }: { classe: ClasseEcole; equipe: EquipeEcole; onBulle: (t: string | null) => void }) {
    const [code, setCode] = useState<ImageCode[]>([]);
    const [etat, setEtat] = useState<"saisie" | "bon" | "faux">("saisie");
    const entrer = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (code.length < 3) return;
        if (codeJuste(classe.id, equipe.id, code)) {
            setEtat("bon");
            onBulle("C'est bien toi ! Touche « Entrer ».");
            requestAnimationFrame(() => entrer.current?.focus());
        } else {
            setEtat("faux");
            onBulle("Réessaie !");
            const t = setTimeout(() => { setCode([]); setEtat("saisie"); }, 900);
            return () => clearTimeout(t);
        }
    }, [code, classe.id, equipe.id, onBulle]);

    const toucher = (id: ImageCode) => { if (code.length < 3 && etat === "saisie") setCode([...code, id]); };
    const effacer = () => { setCode([]); setEtat("saisie"); onBulle(null); };
    const bordure = etat === "bon" ? "border-[#16A34A] bg-[#E7F9EE]" : etat === "faux" ? "border-[#E5484D] bg-[#FFECEC]" : "border-[#2563EB] bg-white";

    return (
        <>
            <div className="mb-[clamp(10px,2dvh,20px)] mt-[clamp(12px,2.4dvh,26px)] flex items-center gap-4">
                <Pastille e={equipe} taille="lg" />
                <div className="flex flex-col">
                    <h1 className="m-0 text-[clamp(26px,4.2dvh,36px)] font-black leading-tight"><span aria-hidden="true">🔐</span> Ton code secret</h1>
                    <span className="text-[16px] font-extrabold text-[#5B6F86]">{equipe.nom} · {equipe.eleve1} & {equipe.eleve2} · {classe.id}</span>
                </div>
            </div>
            <p className="m-0 mb-3 text-[17px] font-extrabold text-[#3D5A78]">Touche tes 3 images secrètes, dans le bon ordre.</p>
            <div className="flex items-center gap-3">
                <div aria-label={`Ton code : ${code.length} image${code.length > 1 ? "s" : ""} sur 3`} role="status" className={`flex gap-3 ${etat === "faux" ? "ge-secoue" : ""}`}>
                    {[0, 1, 2].map((i) => {
                        const img = IMAGES_CODE.find((x) => x.id === code[i]);
                        return (
                            <span key={i} className={`grid size-[clamp(58px,9dvh,80px)] place-items-center rounded-[20px] border-[3px] text-[clamp(30px,4.8dvh,42px)] ${img ? bordure : "border-dashed border-[#CBD5E1]"}`}>
                                {img && <span role="img" aria-label={img.nom}>{img.icone}</span>}
                            </span>
                        );
                    })}
                </div>
                <button onClick={effacer} className="ml-2 h-11 rounded-full bg-[#EEF2F7] px-4 text-[15px] font-black text-[#4A6480]">
                    <span aria-hidden="true">⌫</span> Effacer
                </button>
                <p aria-live="assertive" className={`m-0 ml-1 text-[17px] font-black ${etat === "bon" ? "text-[#16803D]" : "text-[#C62828]"}`}>
                    {etat === "bon" ? "✓ C'est bien toi !" : etat === "faux" ? "✗ Ce n'est pas le bon code" : ""}
                </p>
            </div>
            <ul aria-label="Les 6 images" className="m-0 mt-[clamp(14px,2.6dvh,24px)] grid list-none grid-cols-6 gap-[clamp(8px,1vw,14px)] p-0">
                {IMAGES_CODE.map((img) => (
                    <li key={img.id}>
                        <button
                            onClick={() => toucher(img.id)}
                            disabled={etat !== "saisie"}
                            aria-label={img.nom}
                            className="ge-btn grid aspect-square w-full max-h-[clamp(70px,14dvh,120px)] place-items-center rounded-[24px] border-[3px] border-[#E2E9F2] bg-white text-[clamp(36px,6.4dvh,60px)] hover:border-[#93B4F5] disabled:opacity-60"
                        >
                            <span aria-hidden="true">{img.icone}</span>
                        </button>
                    </li>
                ))}
            </ul>
            <div className="mt-auto flex items-center justify-between gap-4 pt-4">
                <p className="m-0 text-[15px] font-extrabold text-[#4A6480]"><span aria-hidden="true">🙋</span> Code oublié ? Demande à ton enseignant : il peut te le redonner.</p>
                <button
                    ref={entrer}
                    onClick={() => { connecterEleve(classe.id, equipe.id); aller({ page: "accueil" }); }}
                    disabled={etat !== "bon"}
                    className="ge-btn h-[60px] shrink-0 rounded-full bg-[#FACC15] px-8 text-[20px] font-black text-[#3A2400] shadow-[0_6px_0_#D9A400] disabled:bg-[#E5EBF2] disabled:text-[#9AA9BB] disabled:shadow-none"
                >
                    Entrer <span aria-hidden="true">🚀</span>
                </button>
            </div>
        </>
    );
}

// ─── Enseignant ─────────────────────────────────────────────────────────────

function FormEnseignant() {
    const [id, setId] = useState("");
    const [mdp, setMdp] = useState("");
    const [erreur, setErreur] = useState(false);
    const [oubli, setOubli] = useState(false);
    const envoyer = (ev: FormEvent) => {
        ev.preventDefault();
        if (connecterEnseignant(id, mdp)) aller({ page: "accueil" });
        else setErreur(true);
    };
    const champ = "h-[56px] w-full max-w-[520px] rounded-[18px] border-2 border-[#E2E9F2] bg-[#F5F8FC] px-4 text-[17px] font-bold text-[#1B3A5C] outline-none focus:border-[#F97316] focus:bg-white";
    return (
        <>
            <h1 className="m-0 text-[clamp(26px,4.2dvh,36px)] font-black"><span aria-hidden="true">🎓</span> Espace enseignant</h1>
            <p className="m-0 mt-2 text-[16.5px] font-bold text-[#4A6480]">Créez les comptes de vos élèves, suivez leur progression et préparez vos séances.</p>
            <form onSubmit={envoyer} className="mt-[clamp(12px,2.6dvh,26px)] flex flex-col gap-2">
                <label htmlFor="ge-id" className="text-[15px] font-black text-[#3D5A78]">Identifiant</label>
                <input id="ge-id" className={champ} value={id} onChange={(e) => { setId(e.target.value); setErreur(false); }} autoComplete="username" autoCapitalize="none" spellCheck={false} />
                <label htmlFor="ge-mdp" className="mt-2 text-[15px] font-black text-[#3D5A78]">Mot de passe</label>
                <input id="ge-mdp" type="password" className={champ} value={mdp} onChange={(e) => { setMdp(e.target.value); setErreur(false); }} autoComplete="current-password" />
                <p role="alert" className="m-0 min-h-6 text-[15px] font-extrabold text-[#C62828]">{erreur ? "Identifiant ou mot de passe incorrect." : ""}</p>
                <div className="flex flex-wrap items-center gap-5">
                    <button type="submit" className="ge-btn h-[56px] rounded-full bg-[#F97316] px-8 text-[18px] font-black text-white shadow-[0_6px_0_#C2410C]">Se connecter</button>
                    <button type="button" onClick={() => setOubli(true)} className="min-h-11 text-[15.5px] font-black text-[#2563EB] underline-offset-4 hover:underline">Mot de passe oublié ?</button>
                </div>
                {oubli && <p className="m-0 text-[15px] font-bold text-[#4A6480]">Demandez à la personne qui gère le serveur de l'école de réinitialiser votre mot de passe.</p>}
            </form>
            <p className="m-0 mt-3 rounded-2xl bg-[#FFF8E6] px-4 py-2.5 text-[14px] font-bold text-[#7A4A00]">
                <span aria-hidden="true">🧪</span> Version d'essai : compte d'exemple <b>{COMPTE_DEMO.identifiant}</b> / <b>{COMPTE_DEMO.motDePasse}</b>. Ce mot de passe ne protège pas encore les données : la vraie connexion se fera sur le serveur de l'école.
            </p>
            <ul className="m-0 mt-auto grid list-none grid-cols-3 gap-3 p-0 pt-4">
                {[
                    ["👥", "Vous créez les comptes : pas d'e-mail pour les élèves.", "#EFFCF3"],
                    ["🔐", "Codes en images faciles, imprimables pour la classe.", "#EEF4FF"],
                    ["🏫", "Tout restera sur le serveur de l'école (neo.lan).", "#FFF4EA"],
                ].map(([i, t, f]) => (
                    <li key={t} className="flex items-start gap-3 rounded-[20px] px-4 py-3 text-[14.5px] font-extrabold" style={{ background: f }}>
                        <span aria-hidden="true" className="text-2xl">{i}</span> {t}
                    </li>
                ))}
            </ul>
        </>
    );
}
