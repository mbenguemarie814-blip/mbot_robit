// ─── Coder : l'éditeur de blocs façon Scratch ───────────────────────────────

import { useEffect, useMemo, useRef, useState } from "react";
import { BookCheck, Check, Flag, Plus, Save, Square, Trash2, X } from "lucide-react";
import { BackButton, LandscapeGate } from "@/components/ui";
import { FatScrollbar } from "@/components/FatScrollbar";
import { BlockList, BlockView, EditorCtx, type EditorApi } from "@/coder/Blocks";
import { ALL_DEFS, CATEGORIES, DEFS, argKinds, isValueShape, type BlockDef, type Category } from "@/coder/catalog";
import { cleanScripts, cloneWithNewIds, collectIds, findBlock, locate, placeScripts, uid, type Block, type Costume, type Project, type Script, type SpriteDef } from "@/coder/model";
import { Runtime } from "@/coder/runtime";
import { Stage } from "@/coder/Stage";
import { applyDrop, useBlockDrag, type DragSource } from "@/coder/useBlockDrag";
import { C, projectFromTemplate, templateById } from "@/data/projects";
import { coderStartId, getOrCreateProject, rememberLastProject, saveProject, useEquipe } from "@/lib/store";
import { go, replace } from "@/lib/router";
import { useRobot } from "@/hooks/use-robot";

export function CoderPage({ id }: { id?: string }) {
    // « Coder » depuis l'accueil : on ouvre directement l'éditeur, sur le dernier projet
    useEffect(() => { if (!id) replace({ page: "coder", id: coderStartId() }); }, [id]);
    useEffect(() => { if (id) rememberLastProject(id); }, [id]);
    const initial = useMemo(() => (id ? getOrCreateProject(id) : null), [id]);
    if (!id) return null;
    if (!initial) {
        return (
            <div className="p-8 text-center">
                <p className="text-lg font-bold">Ce projet n'existe pas.</p>
                <button className="press mt-4 rounded-full bg-ink px-5 py-2 font-bold text-white" onClick={() => go({ page: "projets" })}>Mes projets</button>
            </div>
        );
    }
    return <Editor key={id} initial={initial} />;
}

function Editor({ initial }: { initial: Project }) {
    const equipe = useEquipe();
    const { isConnected } = useRobot();
    const [project, setProject] = useState<Project>(initial);
    const [spriteName, setSpriteName] = useState<string>(() => initial.sprites.find((s) => s.name !== "Néo")?.name ?? initial.sprites[0]?.name ?? "");
    const [cat, setCat] = useState<Category>("events");
    const [flash, setFlash] = useState<string | null>(null);
    const [library, setLibrary] = useState(false);
    const [zoom, setZoom] = useState(1);
    const runtime = useMemo(() => new Runtime(initial), [initial]);
    const first = useRef(true);

    useEffect(() => () => runtime.stopAll(), [runtime]);
    useEffect(() => {
        runtime.setProject(project);
        if (first.current) { first.current = false; return; }
        saveProject(project);
    }, [project, runtime]);
    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 2200);
        return () => clearTimeout(t);
    }, [flash]);

    const sprite = project.sprites.find((s) => s.name === spriteName) ?? project.sprites[0];
    const places = placeScripts(sprite.scripts, shapeOf);
    const canvasSize = {
        w: Math.max(0, ...places.map((p) => p.x)) + 520,
        h: Math.max(0, ...places.map((p) => p.y + p.h)) + 260,
    };

    const edit = (fn: (p: Project, s: SpriteDef) => void) => {
        setProject((p) => {
            const c = structuredClone(p);
            const s = c.sprites.find((x) => x.name === sprite.name) ?? c.sprites[0];
            freezePositions(s.scripts); // avant : les scripts ne doivent pas bouger
            fn(c, s);
            s.scripts = cleanScripts(s.scripts);
            freezePositions(s.scripts); // après : un nouveau script se range sous les autres
            if (c.status === "nouveau") c.status = "en cours";
            return c;
        });
    };

    const canvasRef = useRef<HTMLDivElement>(null);
    const paletteRef = useRef<HTMLElement>(null);
    const workspaceRef = useRef<HTMLElement>(null);
    const dnd = useBlockDrag({
        canvas: () => ({ el: canvasRef.current, zoom }),
        findBlock: (bid) => findBlock(sprite.scripts, bid),
        chainOf: (bid) => {
            const loc = locate(sprite.scripts, bid);
            return loc?.kind === "stack" ? loc.list.slice(loc.index) : [];
        },
        onDrop: (r) => edit((_, s) => applyDrop(s.scripts, r, uid)),
        onTap: (source: DragSource) => {
            if (source.kind === "move") {
                const script = sprite.scripts.find((sc) => collectIds(sc.blocks).has(source.id));
                if (script) runtime.runScript(sprite.name, script.id);
                return;
            }
            const def = ALL_DEFS.find((d) => d.op === source.block.op)!;
            if (isValueShape(def.shape)) { setFlash("Glisse ce bloc dans une case du programme."); return; }
            edit((_, s) => {
                const nb = cloneWithNewIds(source.block);
                const last = s.scripts.at(-1);
                if (def.shape === "hat" || !last) { s.scripts.push({ id: uid(), blocks: [nb] }); return; }
                let list = last.blocks;
                const tail = list.at(-1);
                if (tail && (tail.op === "forever")) list = tail.body ?? (tail.body = []);
                list.push(nb);
            });
        },
    });

    const api: EditorApi = {
        project,
        sprite,
        hot: dnd.hot,
        dragging: dnd.drag?.started ? dnd.drag.ids : new Set(),
        setArg: (bid, arg, value) => edit((_, s) => {
            const b = findBlock(s.scripts, bid);
            if (b) b.args[arg] = value;
        }),
        beginDrag: dnd.beginDrag,
        newVariable: () => {
            const name = window.prompt("Nom de la nouvelle variable :")?.trim();
            if (!name) return null;
            setProject((p) => p.variables.some((v) => v.name === name) ? p : { ...p, variables: [...p.variables, { name, value: 0, visible: true }] });
            return name;
        },
        newMessage: () => window.prompt("Nom du nouveau message :")?.trim() || null,
    };

    const template = templateById(project.id);
    const loadCorrection = () => {
        if (!template) return;
        if (!window.confirm("Remplacer le programme par la correction ?")) return;
        const c = projectFromTemplate(template, true);
        setProject((p) => ({ ...p, sprites: c.sprites, variables: c.variables, backdrop: c.backdrop }));
        setTimeout(() => runtime.reset(), 0);
        setFlash("Correction chargée.");
    };

    const addSprite = (name: string, costumes: Costume[]) => {
        let n = name, i = 2;
        while (project.sprites.some((s) => s.name === n)) n = `${name} ${i++}`;
        setProject((p) => ({
            ...p,
            sprites: [...p.sprites, { name: n, costumes, costume: 0, x: Math.round(Math.random() * 200 - 100), y: 0, size: 100, visible: true, scripts: [] }],
        }));
        setSpriteName(n);
        setLibrary(false);
    };

    const removeSprite = (name: string) => {
        if (project.sprites.length <= 1) return;
        if (!window.confirm(`Supprimer le sprite « ${name} » et son code ?`)) return;
        setProject((p) => ({ ...p, sprites: p.sprites.filter((s) => s.name !== name) }));
        if (name === spriteName) setSpriteName(project.sprites.find((s) => s.name !== name)?.name ?? "");
    };

    return (
        <EditorCtx.Provider value={api}>
            <div className="flex min-h-full flex-col gap-3 p-3 wide:h-full wide:min-h-0 short:gap-1.5 short:p-1.5 short:pl-[max(0.375rem,env(safe-area-inset-left))] short:pr-[max(0.375rem,env(safe-area-inset-right))]">
                {/* En-tête */}
                <header className="flex shrink-0 flex-wrap items-center gap-2 wide:flex-nowrap">
                    <BackButton />
                    <h1 className="text-2xl font-black short:text-xl">Coder</h1>
                    <span className="flex min-w-0 items-center gap-2 truncate rounded-full bg-white px-3 py-1.5 text-sm font-bold shadow-sm short:py-1">
                        <span className="size-2 shrink-0 rounded-full bg-tile-blue" />
                        <span className="truncate">{project.title}</span>
                    </span>
                    {isConnected && <span className="shrink-0 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">Robot connecté</span>}
                    <div className="ml-auto flex shrink-0 items-center gap-2">
                        <button title="Lancer (drapeau vert)" aria-label="Lancer" className="press grid size-11 place-items-center rounded-xl bg-green-500 text-white shadow" onClick={() => runtime.greenFlag()}>
                            <Flag className="size-6 fill-white" />
                        </button>
                        {/* Le carré rouge arrête tout et remet la scène comme au départ */}
                        <button title="Arrêter" aria-label="Arrêter" className="press grid size-11 place-items-center rounded-xl bg-red-500 text-white shadow" onClick={() => { runtime.stopAll(); runtime.reset(); }}>
                            <Square className="size-5 fill-white" />
                        </button>
                        {equipe.enseignant && template && (
                            <button title="Correction" aria-label="Correction" className="press flex h-11 items-center gap-1.5 rounded-xl bg-amber-400 px-3 font-bold text-amber-950 shadow" onClick={loadCorrection}>
                                <BookCheck className="size-5" /> <span className="hidden sm:inline">Correction</span>
                            </button>
                        )}
                        <button
                            title="J'ai fini"
                            aria-label="J'ai fini"
                            className={`press flex h-11 items-center gap-1.5 rounded-xl px-3 font-bold shadow max-lg:hidden ${project.status === "terminé" ? "bg-emerald-600 text-white" : "bg-white text-emerald-700"}`}
                            onClick={() => { setProject((p) => ({ ...p, status: p.status === "terminé" ? "en cours" : "terminé" })); setFlash(project.status === "terminé" ? "Projet rouvert." : "Bravo, projet terminé !"); }}
                        >
                            <Check className="size-5" /> <span className="hidden sm:inline">{project.status === "terminé" ? "Terminé" : "J'ai fini"}</span>
                        </button>
                        <button title="Sauvegarder" aria-label="Sauvegarder" className="press flex h-11 items-center gap-1.5 rounded-xl bg-tile-violet px-4 font-bold text-white shadow" onClick={() => { saveProject(project); setFlash("Projet sauvegardé !"); }}>
                            <Save className="size-5" /> <span className="hidden sm:inline">Sauvegarder</span>
                        </button>
                    </div>
                </header>
                <LandscapeGate />

                <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] gap-3 wide:grid-cols-[68px_180px_minmax(0,1fr)_minmax(170px,26%)] lg:grid-cols-[76px_210px_minmax(0,1fr)_minmax(300px,34%)] short:gap-1.5 short:grid-cols-[62px_minmax(150px,24%)_minmax(0,1fr)_minmax(150px,22%)]">
                    {/* Scène + sprites (en premier sur téléphone) */}
                    <aside className="order-1 flex min-w-0 flex-col gap-3 wide:order-4 wide:min-h-0 wide:overflow-y-auto short:gap-1.5">
                        <Stage runtime={runtime} project={project} className="shrink-0 shadow-sm" />
                        <div className="rounded-2xl bg-white p-3 shadow-sm short:p-1.5">
                            <h2 className="mb-2 text-sm font-black short:mb-1 short:text-xs">Sprites</h2>
                            <div className="flex flex-wrap gap-2 short:gap-1">
                                {project.sprites.map((s) => (
                                    <div key={s.name} className="relative">
                                        <button
                                            onClick={() => setSpriteName(s.name)}
                                            className={`press flex w-[68px] flex-col items-center gap-0.5 rounded-xl border-2 p-1 short:w-[52px] ${s.name === sprite.name ? "border-tile-violet bg-violet-50" : "border-slate-200 bg-white"}`}
                                        >
                                            <CostumeThumb c={s.costumes[0]} className="size-10 short:size-8" />
                                            <span className="w-full truncate text-center text-[11px] font-bold">{s.name}</span>
                                        </button>
                                        {s.name === sprite.name && project.sprites.length > 1 && (
                                            <button title="Supprimer ce sprite" onClick={() => removeSprite(s.name)} className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-red-500 text-white">
                                                <X className="size-3" />
                                            </button>
                                        )}
                                    </div>
                                ))}
                                <button onClick={() => setLibrary(true)} className="press grid h-[66px] w-[68px] place-items-center rounded-xl border-2 short:h-[54px] short:w-[52px] border-dashed border-slate-300 text-slate-400" title="Ajouter un sprite">
                                    <Plus className="size-6" />
                                </button>
                            </div>
                        </div>
                    </aside>

                    {/* Familles de blocs */}
                    <nav className="order-2 flex min-w-0 gap-1 overflow-x-auto rounded-2xl bg-white p-2 shadow-sm wide:order-1 wide:min-h-0 wide:flex-col wide:overflow-x-hidden wide:overflow-y-auto short:gap-0 short:px-1 short:py-0.5">
                        {CATEGORIES.map((c) => (
                            <button
                                key={c.id}
                                onClick={() => setCat(c.id)}
                                className={`flex min-w-16 shrink-0 flex-col items-center gap-1 rounded-xl px-1 py-1.5 text-[10.5px] font-extrabold wide:min-w-0 short:gap-0 short:py-0.5 short:text-[9px] short:leading-tight ${cat === c.id ? "bg-slate-100" : ""}`}
                            >
                                <span className="size-6 shrink-0 rounded-full short:size-4" style={{ background: c.color, boxShadow: cat === c.id ? `0 0 0 3px white, 0 0 0 5px ${c.color}` : undefined }} />
                                {c.name}
                            </button>
                        ))}
                    </nav>

                    {/* Palette (lâcher un bloc ici = le supprimer) */}
                    <div data-drop="palette" className="relative order-3 min-w-0 wide:order-2 wide:min-h-0">
                    <section ref={paletteRef} data-drop="palette" className={`no-vbar h-full max-h-72 overflow-auto rounded-2xl bg-white p-3 pr-7 shadow-sm wide:max-h-none short:p-2 short:pr-6 ${dnd.hot === "palette" ? "ring-4 ring-red-300" : ""}`}>
                        <h2 className="mb-2 flex items-center gap-2 text-sm font-black">
                            {CATEGORIES.find((c) => c.id === cat)?.name}
                            {dnd.hot === "palette" && <span className="flex items-center gap-1 text-red-600"><Trash2 className="size-4" /> supprimer</span>}
                        </h2>
                        <Palette cat={cat} project={project} sprite={sprite} api={api} />
                    </section>
                    <FatScrollbar target={paletteRef} />
                    </div>

                    {/* Zone de code */}
                    <div data-drop="workspace" className="relative order-4 min-w-0 wide:order-3 wide:min-h-0">
                    <section
                        ref={workspaceRef}
                        data-drop="workspace"
                        className="no-vbar relative flex h-full min-h-80 flex-col overflow-auto rounded-2xl bg-white p-4 pr-7 shadow-sm wide:min-h-0 short:p-2 short:pr-7"
                        style={{ backgroundImage: "radial-gradient(#d7dee8 1px, transparent 1px)", backgroundSize: "18px 18px" }}
                    >
                        {sprite.scripts.length === 0 && (
                            <div className="pointer-events-none absolute inset-0 grid place-items-center p-4 text-center text-sm font-bold text-slate-400">
                                <p>
                                    Glisse des blocs ici pour programmer <b className="text-slate-600">{sprite.name}</b>.<br />
                                    Commence par un bloc jaune « quand … ».<br />
                                    <span className="font-semibold">(Sur tablette, touche un bloc pour l'ajouter.)</span>
                                </p>
                            </div>
                        )}
                        {/* Surface libre : chaque script reste là où on l'a posé */}
                        <div
                            ref={canvasRef}
                            data-drop="workspace"
                            className="relative shrink-0"
                            style={{ zoom, width: canvasSize.w, height: canvasSize.h, minWidth: `${100 / zoom}%`, minHeight: `${100 / zoom}%` }}
                        >
                            {sprite.scripts.map((s, i) => (
                                <div key={s.id} className="absolute drop-shadow-sm" style={{ left: places[i].x, top: places[i].y }}>
                                    <BlockList blocks={s.blocks} top />
                                </div>
                            ))}
                        </div>
                        <div className="pointer-events-none sticky bottom-0 flex justify-end gap-2 pr-1">
                            <button title="Zoom arrière" aria-label="Zoom arrière" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))} className="press pointer-events-auto grid size-10 place-items-center rounded-full border border-slate-200 bg-white text-xl font-black shadow">−</button>
                            <button title="Zoom avant" aria-label="Zoom avant" onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))} className="press pointer-events-auto grid size-10 place-items-center rounded-full border border-slate-200 bg-white text-xl font-black shadow">+</button>
                        </div>
                    </section>
                    <FatScrollbar target={workspaceRef} />
                    </div>
                </div>
            </div>

            {/* Le bloc qui suit le doigt */}
            {dnd.drag?.started && (
                <div className="pointer-events-none fixed z-50 opacity-90" style={{ left: dnd.drag.x - dnd.drag.ox, top: dnd.drag.y - dnd.drag.oy }}>
                    <div className="drop-shadow-lg" style={{ zoom }}>
                        <EditorCtx.Provider value={{ ...api, palette: true, dragging: new Set(), hot: null }}>
                            {dnd.drag.value ? <BlockView block={dnd.drag.chain[0]} /> : <BlockList blocks={dnd.drag.chain} />}
                        </EditorCtx.Provider>
                    </div>
                </div>
            )}

            {flash && (
                <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-5 py-2.5 font-bold text-white shadow-lg">{flash}</div>
            )}

            {library && <SpriteLibrary onPick={addSprite} onClose={() => setLibrary(false)} />}
        </EditorCtx.Provider>
    );
}

const shapeOf = (op: string) => DEFS[op]?.shape;

/** Donne une position fixe aux scripts qui n'en ont pas encore (projets anciens, kits). */
function freezePositions(scripts: Script[]) {
    const pl = placeScripts(scripts, shapeOf);
    scripts.forEach((sc, i) => { if (sc.x === undefined || sc.y === undefined) { sc.x = pl[i].x; sc.y = pl[i].y; } });
}

// ─── Palette ────────────────────────────────────────────────────────────────

function paletteBlock(def: BlockDef, project: Project, sprite: SpriteDef, extra: Record<string, string> = {}): Block {
    const args: Record<string, string> = { ...(def.defaults ?? {}) };
    for (const [arg, kind] of Object.entries(argKinds(def))) {
        if (args[arg] !== undefined) continue;
        if (kind === "costume") args[arg] = sprite.costumes[1]?.name ?? sprite.costumes[0]?.name ?? "";
        if (kind === "sprite") args[arg] = project.sprites.find((s) => s.name !== sprite.name)?.name ?? "";
        if (kind === "var") args[arg] = project.variables[0]?.name ?? "";
        if (kind === "dir") args[arg] = "F";
    }
    Object.assign(args, extra);
    const b: Block = { id: `pal-${def.op}-${extra.v ?? ""}`, op: def.op, args };
    if (def.shape === "c" || def.shape === "c2") b.body = [];
    if (def.shape === "c2") b.body2 = [];
    return b;
}

function Palette({ cat, project, sprite, api }: { cat: Category; project: Project; sprite: SpriteDef; api: EditorApi }) {
    const defs = ALL_DEFS.filter((d) => d.cat === cat && !d.hidden);
    const palApi = { ...api, palette: true };
    return (
        <EditorCtx.Provider value={palApi}>
            <div className="flex flex-col items-start gap-2.5">
                {cat === "variables" && (
                    <>
                        <button className="press rounded-full border-2 border-[var(--color-blk-variables)] px-3 py-1 text-sm font-bold text-orange-700" onClick={() => api.newVariable()}>
                            Créer une variable
                        </button>
                        {project.variables.map((v) => (
                            <BlockView key={v.name} block={paletteBlock(ALL_DEFS.find((d) => d.op === "varGet")!, project, sprite, { v: v.name })} />
                        ))}
                        {project.variables.length === 0 && <p className="text-xs font-semibold text-slate-500">Pas encore de variable.</p>}
                    </>
                )}
                {cat === "robot" && (
                    <p className="text-xs font-semibold text-slate-500">Ces blocs font bouger le vrai robot. Relie-le d'abord dans « Connecter ».</p>
                )}
                {defs.map((d) => <BlockView key={d.op} block={paletteBlock(d, project, sprite)} />)}
            </div>
        </EditorCtx.Provider>
    );
}

// ─── Bibliothèque de sprites ────────────────────────────────────────────────

const LIBRARY: { name: string; costumes: () => Costume[] }[] = [
    { name: "Néo", costumes: () => [C.neo()] },
    { name: "Plante", costumes: () => [C.planteJoyeuse(), C.planteTriste()] },
    { name: "Arrosoir", costumes: () => [C.arrosoir()] },
    { name: "Pompe", costumes: () => [C.pompeArretee(), C.pompeMarche()] },
    { name: "Interrupteur", costumes: () => [C.interOuvert(), C.interFerme()] },
    { name: "Pile", costumes: () => [C.pile()] },
    { name: "Poubelle", costumes: () => [C.poubelleFermee(), C.poubelleOuverte()] },
    { name: "Œil", costumes: () => [C.oeil()] },
    { name: "Cerveau", costumes: () => [C.cerveau()] },
    { name: "Bac jaune", costumes: () => [C.bac("jaune")] },
    { name: "Bac bleu", costumes: () => [C.bac("bleu")] },
    { name: "Bac vert", costumes: () => [C.bac("vert")] },
    { name: "Bouteille", costumes: () => [C.emoji("Bouteille", "🧴")] },
    { name: "Journal", costumes: () => [C.emoji("Journal", "📰")] },
    { name: "Banane", costumes: () => [C.emoji("Banane", "🍌")] },
    { name: "Soleil", costumes: () => [C.emoji("Soleil", "☀️")] },
    { name: "Nuage", costumes: () => [C.emoji("Nuage", "🌧️")] },
    { name: "Main", costumes: () => [C.emoji("Main", "✋")] },
];

function SpriteLibrary({ onPick, onClose }: { onPick: (name: string, c: Costume[]) => void; onClose: () => void }) {
    return (
        <div className="fixed inset-0 z-40 grid place-items-center bg-slate-900/40 p-4" onClick={onClose}>
            <div className="max-h-[85vh] w-full max-w-2xl overflow-auto rounded-3xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-xl font-black">Choisis un sprite</h2>
                    <button onClick={onClose} className="grid size-9 place-items-center rounded-full bg-slate-100"><X className="size-5" /></button>
                </div>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                    {LIBRARY.map((l) => {
                        const cs = l.costumes();
                        return (
                            <button key={l.name} onClick={() => onPick(l.name, cs)} className="press flex flex-col items-center gap-1 rounded-2xl border-2 border-slate-100 p-2 hover:border-tile-violet">
                                <CostumeThumb c={cs[0]} className="size-14" />
                                <span className="text-xs font-bold">{l.name}</span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

function CostumeThumb({ c, className }: { c: Costume; className?: string }) {
    if (c.src) return <img src={c.src} alt="" className={`${className} object-contain`} draggable={false} />;
    return <span className={`${className} grid place-items-center text-3xl leading-none`}>{c.emoji}</span>;
}
