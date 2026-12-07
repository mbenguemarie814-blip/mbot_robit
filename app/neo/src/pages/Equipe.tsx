// ─── Commencer (nom de l'équipe) et Profil (réglages enseignant) ────────────

import { useState } from "react";
import { BigButton, Card, Neo, Page } from "@/components/ui";
import { go } from "@/lib/router";
import { resetAll, setEquipe, useEquipe } from "@/lib/store";
import { SEANCES, seance } from "@/data/seances";

export function Commencer() {
    const equipe = useEquipe();
    const [name, setName] = useState(equipe.name);
    const s = seance(equipe.seance);

    return (
        <Page title="Commencer">
            <Card className="flex flex-col items-center gap-3 text-center">
                <Neo className="floaty size-36" />
                <p className="text-2xl font-black">Salut ! Moi, c'est Néo.</p>
                <p className="font-bold text-ink-soft">
                    Je suis un robot jardinier. Ensemble, on va fabriquer un jardin et une poubelle intelligents :
                    ils vont <b>sentir</b>, <b>décider</b> et <b>agir</b> tout seuls !
                </p>
            </Card>

            <Card className="flex flex-col gap-3">
                <label htmlFor="team" className="text-lg font-black">Comment s'appelle ton équipe ?</label>
                <input
                    id="team"
                    value={name}
                    maxLength={30}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Les Tournesols"
                    className="rounded-2xl border-2 border-slate-200 px-4 py-3 text-lg font-bold outline-none focus:border-tile-blue"
                />
                <BigButton
                    disabled={!name.trim()}
                    color="bg-tile-blue text-white"
                    onClick={() => { setEquipe({ name: name.trim() }); go({ page: "apprendre" }); }}
                >
                    C'est parti pour la séance {s.n} !
                </BigButton>
            </Card>

            <Card>
                <p className="mb-3 text-lg font-black">Comment ça marche ?</p>
                <ol className="space-y-3 font-bold">
                    <li className="flex gap-3"><Num n={1} color="bg-tile-yellow" /> <span><b>Apprendre</b> : je suis le chemin des séances.</span></li>
                    <li className="flex gap-3"><Num n={2} color="bg-tile-violet" /> <span><b>Coder</b> : j'assemble des blocs, puis je clique sur le drapeau vert.</span></li>
                    <li className="flex gap-3"><Num n={3} color="bg-tile-teal" /> <span><b>Connecter</b> : je relie le vrai robot au téléphone ou à l'ordinateur.</span></li>
                    <li className="flex gap-3"><Num n={4} color="bg-tile-green" /> <span><b>Contrôler</b> : je pilote le robot avec les flèches.</span></li>
                </ol>
            </Card>
        </Page>
    );
}

function Num({ n, color }: { n: number; color: string }) {
    return <span className={`grid size-8 shrink-0 place-items-center rounded-full font-black text-white ${color}`}>{n}</span>;
}

export function Profil() {
    const equipe = useEquipe();
    return (
        <Page title="Mon équipe">
            <Card className="flex flex-col gap-3">
                <label htmlFor="team" className="font-black">Nom de l'équipe</label>
                <input
                    id="team"
                    value={equipe.name}
                    maxLength={30}
                    onChange={(e) => setEquipe({ name: e.target.value })}
                    className="rounded-2xl border-2 border-slate-200 px-4 py-3 text-lg font-bold outline-none focus:border-tile-blue"
                />
            </Card>

            <Card className="flex flex-col gap-4">
                <label className="flex items-center justify-between gap-4">
                    <span>
                        <span className="block font-black">Mode enseignant</span>
                        <span className="text-sm font-semibold text-ink-soft">Choisir la séance du jour et charger les corrections dans « Coder ».</span>
                    </span>
                    <input type="checkbox" className="size-6 accent-tile-violet" checked={equipe.enseignant} onChange={(e) => setEquipe({ enseignant: e.target.checked })} />
                </label>
                {equipe.enseignant && (
                    <label className="flex flex-col gap-2">
                        <span className="font-black">Séance du jour</span>
                        <select
                            value={equipe.seance}
                            onChange={(e) => setEquipe({ seance: Number(e.target.value) })}
                            className="rounded-2xl border-2 border-slate-200 px-4 py-3 font-bold"
                        >
                            {SEANCES.map((s) => <option key={s.n} value={s.n}>Séance {s.n} : {s.step}</option>)}
                        </select>
                    </label>
                )}
            </Card>

            {equipe.enseignant && (
                <Card className="flex flex-col gap-3">
                    <p className="font-black">Effacer les projets</p>
                    <p className="text-sm font-semibold text-ink-soft">Remet tous les projets de cet appareil à zéro (utile entre deux groupes).</p>
                    <BigButton
                        color="bg-red-500 text-white"
                        onClick={() => { if (window.confirm("Effacer tous les projets de cet appareil ?")) resetAll(); }}
                    >
                        Effacer tous les projets
                    </BigButton>
                </Card>
            )}
        </Page>
    );
}
