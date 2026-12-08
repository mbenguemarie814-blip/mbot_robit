// ─── Commencer : la première rencontre avec Néo, en 5 étapes ────────────────
// D'après la maquette « commencer.png » : barre de 5 ronds, Néo qui parle aux
// élèves avec leurs prénoms, boutons Retour / Suivant en bas (« Suivant »
// grisé tant que l'étape n'est pas faite).

import { useMemo, useState, type ReactNode } from "react";
import { Award, BookOpen, Bluetooth, Check, ChevronLeft, ChevronRight, Code2, Home, Link2, Play, Puzzle, Sprout, Usb, Users, Wifi } from "lucide-react";
import { BackButton, Neo } from "@/components/ui";
import { BlockList, EditorCtx, type EditorApi } from "@/coder/Blocks";
import { B } from "@/coder/model";
import { blankProject } from "@/data/projects";
import { useRobot } from "@/hooks/use-robot";
import { go } from "@/lib/router";
import { setEquipe, useEquipe, type Equipe } from "@/lib/store";

const STEP_KEY = "neo:commencer-etape";
const STEPS = [
    { icon: Users, name: "Votre binôme" },
    { icon: Sprout, name: "Votre projet" },
    { icon: Link2, name: "Relier Néo" },
    { icon: Code2, name: "Ton 1er programme" },
    { icon: Check, name: "Bravo !" },
];
const CLASSES = ["CE2", "CM1", "CM2"] as const;
const PROJETS = {
    jardin: { title: "Jardin intelligent", img: "/assets/costumes/plante-joyeuse.svg", text: "La plante qui s'arrose toute seule", bg: "bg-green-50", ring: "border-green-500", dot: "bg-green-500" },
    poubelle: { title: "Poubelle intelligente", img: "/assets/costumes/poubelle-fermee.svg", text: "La poubelle qui s'ouvre toute seule", bg: "bg-blue-50", ring: "border-blue-500", dot: "bg-blue-500" },
} as const;

export function Commencer() {
    const equipe = useEquipe();
    const robot = useRobot();
    // On garde l'étape en mémoire : « Relier Néo » part sur la page Connecter et revient
    const [step, setStep] = useState(() => Math.min(5, Math.max(1, Number(sessionStorage.getItem(STEP_KEY)) || 1)));
    const [eleve1, setEleve1] = useState(equipe.eleve1 ?? "");
    const [eleve2, setEleve2] = useState(equipe.eleve2 ?? "");
    const [tried, setTried] = useState(false);
    const [neoSays, setNeoSays] = useState<string | null>(null);
    const [jump, setJump] = useState(0);

    const a = eleve1.trim(), m = eleve2.trim();
    const names = a && m ? `${a} et ${m}` : a || m;
    const goStep = (n: number) => { setStep(n); sessionStorage.setItem(STEP_KEY, String(n)); window.scrollTo(0, 0); };
    const save = (patch: Partial<Equipe>) => setEquipe(patch);

    const done: Record<number, boolean> = {
        1: !!a && !!m && !!equipe.classe,
        2: !!equipe.projet,
        3: true, // on peut relier Néo plus tard
        4: tried,
        5: true,
    };

    const next = () => {
        if (step === 1) save({ eleve1: a, eleve2: m, name: `${a} et ${m}` });
        if (step === 4) save({ premiersPas: true });
        goStep(Math.min(5, step + 1));
    };

    const tryProgram = () => {
        setNeoSays("Bonjour !");
        setJump((j) => j + 1);
        setTimeout(() => {
            setNeoSays(null);
            setTried(true);
        }, 2000);
    };

    const projet = equipe.projet ? PROJETS[equipe.projet] : null;
    const bubble = [
        "Salut ! Moi, c'est Néo. Comment vous appelez-vous ?",
        `Enchanté, ${names || "les amis"} ! On construit quoi ensemble ?`,
        robot.isConnected ? `On est reliés, ${names} ! Je suis prêt.` : `Génial, un ${projet?.title.toLowerCase() ?? "projet"} ! Maintenant, relie-moi pour qu'on joue ensemble.`,
        neoSays ?? (tried ? "Tu as vu ? J'ai dit bonjour et j'ai avancé de 10 pas !" : "Voici ton 1er programme. Appuie sur « Essayer » pour me voir bouger !"),
        `Bravo ${names} ! Vous avez gagné votre premier badge !`,
    ][step - 1].replace(/ ([!?])/g, "\u00a0$1"); // « ! » et « ? » restent collés au mot

    return (
        <div className="mx-auto flex min-h-full w-full max-w-xl flex-col gap-4 px-4 pb-4 pt-4">
            <header className="flex items-center gap-3">
                <BackButton />
                <h1 className="text-2xl font-black sm:text-3xl">Commencer</h1>
                <span className="ml-auto rounded-full bg-white px-4 py-1.5 font-black text-indigo-600 shadow-sm">Étape {step} / 5</span>
            </header>

            <Progress step={step} />

            {/* Néo parle */}
            <div className="flex items-center gap-3">
                <Neo key={jump} className={`size-28 shrink-0 sm:size-32 ${jump ? "neo-jump" : "floaty"}`} />
                <p className={`flex-1 rounded-3xl rounded-tl-md bg-white px-5 py-4 text-lg font-black leading-snug shadow-sm transition ${neoSays ? "scale-105 text-indigo-700" : ""}`}>
                    {bubble}
                </p>
            </div>

            <section className="flex flex-1 flex-col gap-4 rounded-[2rem] bg-white p-5 shadow-[0_8px_30px_-12px_rgb(30_58_95/0.25)]">
                {step === 1 && (
                    <>
                        <h2 className="text-2xl font-black">Votre binôme</h2>
                        <Field label="Prénom de l'élève 1" value={eleve1} onChange={setEleve1} placeholder="Ex. Awa" />
                        <Field label="Prénom de l'élève 2" value={eleve2} onChange={setEleve2} placeholder="Ex. Moussa" />
                        <div className="flex flex-col gap-2">
                            <span className="font-black text-ink-soft">Votre classe</span>
                            <div className="grid grid-cols-3 gap-3">
                                {CLASSES.map((c) => (
                                    <button
                                        key={c}
                                        onClick={() => save({ classe: c })}
                                        aria-pressed={equipe.classe === c}
                                        className={`press rounded-2xl border-2 py-3 text-lg font-black ${equipe.classe === c ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 bg-slate-50"}`}
                                    >
                                        {c}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </>
                )}

                {step === 2 && (
                    <>
                        <h2 className="text-2xl font-black">Votre projet</h2>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {(Object.keys(PROJETS) as (keyof typeof PROJETS)[]).map((k) => {
                                const p = PROJETS[k];
                                const on = equipe.projet === k;
                                return (
                                    <button
                                        key={k}
                                        onClick={() => save({ projet: k })}
                                        aria-pressed={on}
                                        className={`press relative flex items-center gap-4 rounded-3xl border-[3px] p-4 text-left sm:flex-col sm:text-center ${p.bg} ${on ? p.ring : "border-transparent"}`}
                                    >
                                        {on && <span className={`absolute right-3 top-3 grid size-7 place-items-center rounded-full text-white ${p.dot}`}><Check className="size-4" strokeWidth={3} /></span>}
                                        <img src={p.img} alt="" className="size-24 shrink-0 object-contain" />
                                        <span className="pr-7 sm:pr-0">
                                            <span className="block text-xl font-black">{p.title}</span>
                                            <span className="block font-bold text-ink-soft">{p.text}</span>
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </>
                )}

                {step === 3 && (
                    <>
                        <h2 className="text-2xl font-black">Relier Néo</h2>
                        <div className="grid grid-cols-3 gap-2">
                            <Way icon={Bluetooth} name="Bluetooth" hint="Sans fil, tout près" grad="from-violet-600 to-indigo-600" />
                            <Way icon={Wifi} name="Wi-Fi" hint="Même réseau" grad="from-emerald-500 to-teal-600" />
                            <Way icon={Usb} name="Câble USB" hint="Branché au câble" grad="from-fuchsia-500 to-pink-600" />
                        </div>
                        {robot.isConnected ? (
                            <p className="flex items-center gap-3 rounded-2xl bg-emerald-50 px-4 py-3 font-black text-emerald-800">
                                <Check className="size-6" strokeWidth={3} /> Néo est relié : {robot.robot?.nickname ?? robot.robot?.name}
                            </p>
                        ) : (
                            <button
                                onClick={() => go({ page: "connecter" })}
                                className="press flex items-center justify-center gap-3 rounded-full bg-gradient-to-r from-teal-600 to-indigo-600 px-6 py-4 text-lg font-black text-white shadow"
                            >
                                <Link2 className="size-6" /> Relier Néo maintenant
                            </button>
                        )}
                        <Tip>Pas de robot sous la main ? Touche « Suivant » : tu pourras relier Néo plus tard avec la tuile « Connecter » de l'accueil.</Tip>
                    </>
                )}

                {step === 4 && (
                    <>
                        <h2 className="text-2xl font-black">Ton 1er programme</h2>
                        <p className="font-bold text-ink-soft">Les blocs s'emboîtent comme dans Scratch. Lis-les de haut en bas :</p>
                        <FirstProgram />
                        <button
                            onClick={tryProgram}
                            disabled={!!neoSays}
                            className="press flex items-center justify-center gap-3 rounded-full bg-gradient-to-r from-green-500 to-emerald-700 px-6 py-4 text-lg font-black text-white shadow disabled:opacity-70"
                        >
                            <Play className="size-6 fill-white" /> {neoSays ? "Néo joue le programme…" : tried ? "Essayer encore" : "Essayer le programme"}
                        </button>
                        {!tried && <Tip>Essaie le programme pour passer à la suite.</Tip>}
                    </>
                )}

                {step === 5 && (
                    <>
                        <div className="flex flex-col items-center gap-2 text-center">
                            <span className="grid size-28 place-items-center rounded-full bg-gradient-to-br from-amber-300 to-orange-500 text-white shadow-[0_10px_30px_-8px_rgb(245_158_11/0.8)] ring-8 ring-amber-100">
                                <Award className="size-14" strokeWidth={2.2} />
                            </span>
                            <p className="text-sm font-black uppercase tracking-wider text-amber-700">Badge gagné</p>
                            <h2 className="text-3xl font-black">Premiers pas</h2>
                        </div>
                        <dl className="grid gap-2 rounded-2xl bg-slate-50 p-4 font-bold">
                            <Row label="Binôme" value={names} />
                            <Row label="Classe" value={equipe.classe ?? "—"} />
                            <Row label="Projet" value={projet?.title ?? "—"} />
                        </dl>
                        <div className="flex flex-col gap-3">
                            <Action icon={BookOpen} grad="from-amber-400 to-orange-500" onClick={() => go({ page: "apprendre" })}>Voir les séances</Action>
                            <Action icon={Puzzle} grad="from-violet-500 to-indigo-600" onClick={() => go({ page: "coder" })}>Aller coder</Action>
                            <Action icon={Home} grad="from-slate-500 to-slate-700" onClick={() => go({ page: "accueil" })}>Aller à l'accueil</Action>
                        </div>
                    </>
                )}
            </section>

            {/* Retour / Suivant */}
            {step < 5 && (
                <nav className="sticky bottom-3 flex gap-3">
                    {step > 1 && (
                        <button onClick={() => goStep(step - 1)} className="press flex items-center justify-center gap-1 rounded-full bg-white px-6 py-4 text-lg font-black text-ink shadow">
                            <ChevronLeft className="size-6" /> Retour
                        </button>
                    )}
                    <button
                        onClick={next}
                        disabled={!done[step]}
                        className="press flex flex-1 items-center justify-center gap-1 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-4 text-lg font-black text-white shadow-[0_8px_20px_-8px_rgb(79_70_229/0.7)] disabled:bg-none disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
                    >
                        Suivant <ChevronRight className="size-6" />
                    </button>
                </nav>
            )}
        </div>
    );
}

/** Les 5 ronds : en cours bleu, terminés verts avec une coche, à venir gris. */
function Progress({ step }: { step: number }) {
    return (
        <ol className="flex items-center" aria-label={`Étape ${step} sur 5`}>
            {STEPS.map((s, i) => {
                const n = i + 1;
                const state = n < step ? "done" : n === step ? "now" : "later";
                const Icon = state === "done" ? Check : s.icon;
                return (
                    <li key={n} className={`flex items-center ${n < 5 ? "flex-1" : ""}`} title={s.name}>
                        <span className={`grid shrink-0 place-items-center rounded-full ${state === "now" ? "size-12 bg-indigo-600 text-white ring-[6px] ring-indigo-200" : state === "done" ? "size-10 bg-green-500 text-white" : "size-10 bg-slate-200 text-slate-500"}`}>
                            <Icon className="size-5" strokeWidth={state === "done" ? 3.5 : 2.5} />
                        </span>
                        {n < 5 && <span className={`mx-1.5 h-1.5 flex-1 rounded-full ${n < step ? "bg-green-400" : "bg-slate-200"}`} />}
                    </li>
                );
            })}
        </ol>
    );
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
    return (
        <label className="flex flex-col gap-2">
            <span className="font-black text-ink-soft">{label}</span>
            <input
                value={value}
                maxLength={20}
                autoComplete="off"
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-3.5 text-lg font-bold outline-none placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white"
            />
        </label>
    );
}

function Way({ icon: Icon, name, hint, grad }: { icon: typeof Wifi; name: string; hint: string; grad: string }) {
    return (
        <div className="flex flex-col items-center gap-1 rounded-3xl bg-slate-50 px-1 py-3 text-center">
            <span className={`grid size-12 place-items-center rounded-2xl bg-gradient-to-br text-white shadow ${grad}`}><Icon className="size-6" /></span>
            <span className="font-black leading-tight">{name}</span>
            <span className="text-xs font-bold text-ink-soft">{hint}</span>
        </div>
    );
}

/** Le petit script, dessiné avec les vrais blocs de Coder (non modifiables). */
function FirstProgram() {
    const api = useMemo<EditorApi>(() => {
        const project = blankProject("demo-commencer", "Démo");
        return {
            project,
            sprite: project.sprites[0],
            palette: true,
            hot: null,
            dragging: new Set(),
            setArg: () => {},
            beginDrag: () => {},
            newVariable: () => null,
            newMessage: () => null,
        };
    }, []);
    const blocks = useMemo(() => [
        B("whenFlag"),
        B("sayFor", { text: "Bonjour !", secs: "2" }),
        B("move", { n: "10" }),
    ], []);
    return (
        <div className="overflow-x-auto rounded-2xl bg-slate-50 p-4" style={{ backgroundImage: "radial-gradient(#d7dee8 1px, transparent 1px)", backgroundSize: "18px 18px" }}>
            <EditorCtx.Provider value={api}>
                <div className="pointer-events-none w-fit drop-shadow-sm"><BlockList blocks={blocks} /></div>
            </EditorCtx.Provider>
        </div>
    );
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-soft">{label}</dt>
            <dd className="text-right font-black">{value}</dd>
        </div>
    );
}

function Action({ icon: Icon, grad, onClick, children }: { icon: typeof Wifi; grad: string; onClick: () => void; children: ReactNode }) {
    return (
        <button onClick={onClick} className={`press flex items-center justify-center gap-3 rounded-full bg-gradient-to-r px-6 py-4 text-lg font-black text-white shadow ${grad}`}>
            <Icon className="size-6" /> {children}
        </button>
    );
}

function Tip({ children }: { children: ReactNode }) {
    return (
        <p className="flex items-start gap-3 rounded-2xl bg-amber-50 px-4 py-3 font-bold text-amber-900">
            <span className="text-xl leading-none">💡</span>
            <span>{children}</span>
        </p>
    );
}
