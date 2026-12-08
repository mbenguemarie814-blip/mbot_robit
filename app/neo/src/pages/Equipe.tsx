// ─── Profil (« Mon équipe » : nom, réglages enseignant) ──────────────────────
// La page Commencer est dans Commencer.tsx.

import { BigButton, Card, Page } from "@/components/ui";
import { resetAll, setEquipe, useEquipe } from "@/lib/store";
import { SEANCES } from "@/data/seances";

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
