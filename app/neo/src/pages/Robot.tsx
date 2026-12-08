// ─── Connecter le vrai robot ────────────────────────────────────────────────
// D'après la maquette « connection.png » : Néo en haut, trois façons de le
// relier (Bluetooth, Wi-Fi, câble USB), les étapes à suivre et un gros bouton.
// La liaison et la détection viennent de robot-pilot :
// src/lib/robot-connection.ts et src/lib/robot/.

import { useState, type ReactNode } from "react";
import { Bluetooth, Check, ChevronDown, Copy, Gamepad2, Loader2, Puzzle, Search, Unplug, Usb, Wifi } from "lucide-react";
import { BackButton, Neo } from "@/components/ui";
import { useRobot, type ConnectionMode } from "@/hooks/use-robot";
import { go } from "@/lib/router";

const WIFI_KEY = "neo:wifi";
const MODE_KEY = "neo:mode-connexion";

/** Réseau créé par l'ESP32 (voir le firmware esp32c3_supermini). */
const ESP_SSID = "Robotik-ESP32";
const ESP_PASS = "robot1234";
const ESP_HOST = "192.168.4.1";

type Choice = "bluetooth" | "wifi" | "usb";

const CHOICES: { id: Choice; name: string; hint: string; icon: typeof Wifi; grad: string; ring: string }[] = [
    { id: "bluetooth", name: "Bluetooth", hint: "Sans fil, tout près", icon: Bluetooth, grad: "from-violet-600 to-indigo-600", ring: "border-indigo-600" },
    { id: "wifi", name: "Wi-Fi", hint: "Même réseau", icon: Wifi, grad: "from-emerald-500 to-teal-600", ring: "border-teal-600" },
    { id: "usb", name: "Câble USB", hint: "Branché au câble", icon: Usb, grad: "from-fuchsia-500 to-pink-600", ring: "border-pink-600" },
];
const CHOICE = Object.fromEntries(CHOICES.map((c) => [c.id, c])) as Record<Choice, (typeof CHOICES)[number]>;

export function Connecter() {
    const r = useRobot();
    const [choice, setChoice] = useState<Choice>(() => (localStorage.getItem(MODE_KEY) as Choice) || "bluetooth");
    const [host, setHost] = useState(() => localStorage.getItem(WIFI_KEY) ?? ESP_HOST);
    const c = CHOICE[choice] ?? CHOICES[0];

    const pick = (id: Choice) => { setChoice(id); localStorage.setItem(MODE_KEY, id); };

    const connect = async () => {
        const m: ConnectionMode = choice === "usb" ? "webserial" : choice;
        if (m === "wifi") {
            const h = host.trim().replace(/^ws:\/\//, "").replace(/\/$/, "");
            localStorage.setItem(WIFI_KEY, h);
            r.setWsUrl(`ws://${h.includes(":") ? h : `${h}:81`}`);
        }
        await r.connect(m);
    };

    const busy = r.isConnecting;
    const connected = r.isConnected && !!r.robot;
    const hasSerial = typeof navigator !== "undefined" && "serial" in navigator;
    const hasBle = typeof navigator !== "undefined" && "bluetooth" in navigator;
    const supported = choice === "bluetooth" ? hasBle : choice === "usb" ? hasSerial : true;

    return (
        <div className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 pb-10 pt-4">
            <header className="flex items-center gap-3">
                <BackButton />
                <h1 className="text-2xl font-black sm:text-3xl">Connecter</h1>
                <span className={`ml-auto flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-black shadow-sm ${connected ? "text-emerald-800" : "text-red-700"}`}>
                    <span className={`size-2.5 rounded-full ${connected ? "bg-emerald-500" : "bg-red-500"}`} />
                    {connected ? "Néo connecté" : "Néo non connecté"}
                </span>
            </header>

            {/* Néo et sa bulle */}
            <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-teal-600 via-sky-600 to-indigo-600 px-4 pb-5 pt-6 shadow-[0_12px_30px_-12px_rgb(30_58_95/0.5)]">
                <span className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-white/10" />
                <span className="pointer-events-none absolute -bottom-20 -left-16 size-48 rounded-full bg-white/10" />
                <div className="relative mx-auto grid size-44 place-items-center rounded-full border-2 border-dashed border-white/60">
                    <Neo className="floaty size-36" />
                    <span className={`absolute -right-1 top-3 grid size-12 place-items-center rounded-full border-4 border-white bg-gradient-to-br text-white shadow-lg ${connected ? "from-emerald-500 to-green-600" : c.grad}`}>
                        {connected ? <Check className="size-6" strokeWidth={3} /> : <c.icon className="size-6" />}
                    </span>
                </div>
                <p className="relative mx-auto mt-4 w-fit rounded-full bg-white px-5 py-2 text-center font-black text-ink shadow">
                    {connected ? "On est reliés, on joue ?" : busy ? "Je te cherche…" : "Relie-moi pour jouer ensemble !"}
                </p>
            </section>

            {connected ? (
                <Connected />
            ) : (
                <>
                    <h2 className="px-1 text-lg font-black">Comment relier Néo ?</h2>
                    <div className="grid grid-cols-3 gap-2 sm:gap-3">
                        {CHOICES.map((ch) => {
                            const on = ch.id === choice;
                            return (
                                <button
                                    key={ch.id}
                                    onClick={() => pick(ch.id)}
                                    disabled={busy}
                                    aria-pressed={on}
                                    className={`press relative flex flex-col items-center gap-1 rounded-3xl border-[3px] bg-white px-1 py-3 text-center shadow-sm ${on ? ch.ring : "border-transparent"}`}
                                >
                                    {on && <span className={`absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-gradient-to-br text-white ${ch.grad}`}><Check className="size-4" strokeWidth={3} /></span>}
                                    <span className={`grid size-14 place-items-center rounded-2xl bg-gradient-to-br text-white shadow ${ch.grad}`}><ch.icon className="size-7" /></span>
                                    <span className="text-base font-black leading-tight sm:text-lg">{ch.name}</span>
                                    <span className="text-xs font-bold text-ink-soft sm:text-sm">{ch.hint}</span>
                                </button>
                            );
                        })}
                    </div>

                    <section className="flex flex-col gap-4 rounded-[2rem] bg-white p-5 shadow-[0_8px_30px_-12px_rgb(30_58_95/0.25)]">
                        {choice === "bluetooth" && (
                            <Steps grad={c.grad} items={[
                                "Allume Néo : sa lumière clignote en bleu.",
                                "Approche le téléphone de Néo (moins de 2 pas).",
                                "Touche le bouton, puis choisis Néo dans la liste.",
                            ]} />
                        )}
                        {choice === "wifi" && <WifiSteps grad={c.grad} host={host} setHost={setHost} />}
                        {choice === "usb" && (
                            <Steps grad={c.grad} items={[
                                "Branche le câble USB entre Néo et l'ordinateur.",
                                "Ouvre l'app dans Chrome ou Edge.",
                                "Touche le bouton, puis choisis le port de Néo.",
                            ]} />
                        )}

                        <Link icon={c.icon} grad={c.grad} />

                        <Tip>
                            {choice === "bluetooth" && "Le Bluetooth doit être activé sur le téléphone."}
                            {choice === "wifi" && "Ouvre l'app AVANT de changer de Wi-Fi : le réseau de Néo n'a pas internet."}
                            {choice === "usb" && "Le câble marche sur ordinateur. Sur téléphone, prends plutôt le Bluetooth."}
                        </Tip>

                        {!supported && (
                            <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-800">
                                {choice === "bluetooth"
                                    ? "Ce navigateur ne sait pas faire le Bluetooth : ouvre l'app dans Chrome ou Edge."
                                    : "Ce navigateur ne sait pas utiliser le câble : ouvre l'app dans Chrome ou Edge sur un ordinateur."}
                            </p>
                        )}
                        {r.lastError && !busy && <p className="rounded-2xl bg-red-100 px-4 py-3 font-bold text-red-800">{r.lastError}</p>}
                        {busy && (
                            <p className="flex items-center gap-3 rounded-2xl bg-blue-50 px-4 py-3 font-bold text-blue-900">
                                <Loader2 className="size-5 shrink-0 animate-spin" /> {r.step ?? "Connexion…"}
                            </p>
                        )}

                        <button
                            onClick={connect}
                            disabled={busy || !supported || (choice === "wifi" && !host.trim())}
                            className={`press flex items-center justify-center gap-3 rounded-full bg-gradient-to-r px-6 py-4 text-lg font-black text-white shadow-[0_8px_20px_-8px_rgb(79_70_229/0.7)] disabled:opacity-50 ${c.grad}`}
                        >
                            {busy ? <Loader2 className="size-6 animate-spin" /> : choice === "bluetooth" ? <Search className="size-6" strokeWidth={3} /> : <c.icon className="size-6" />}
                            {busy ? "Connexion…" : choice === "bluetooth" ? "Chercher Néo autour de moi" : choice === "wifi" ? "Se connecter en Wi-Fi" : "Choisir le port USB"}
                        </button>
                    </section>
                </>
            )}
        </div>
    );
}

function Connected() {
    const r = useRobot();
    const robot = r.robot!;
    return (
        <section className="flex flex-col gap-3 rounded-[2rem] bg-white p-5 shadow-[0_8px_30px_-12px_rgb(30_58_95/0.25)]">
            <div className="text-center">
                <p className="text-2xl font-black">Néo est relié !</p>
                <p className="font-bold text-ink-soft">{robot.nickname ?? robot.name}</p>
                <p className="text-sm font-semibold text-ink-soft">{robot.via} · {robot.board}{robot.firmware ? ` · version ${robot.firmware}` : ""}</p>
            </div>
            <button onClick={() => go({ page: "controler" })} className="press flex items-center justify-center gap-3 rounded-full bg-gradient-to-r from-green-500 to-emerald-700 px-6 py-4 text-lg font-black text-white shadow">
                <Gamepad2 className="size-6" /> Contrôler Néo
            </button>
            <button onClick={() => go({ page: "coder" })} className="press flex items-center justify-center gap-3 rounded-full bg-gradient-to-r from-violet-500 to-indigo-600 px-6 py-4 text-lg font-black text-white shadow">
                <Puzzle className="size-6" /> Coder Néo
            </button>
            <button onClick={() => r.disconnect()} className="press flex items-center justify-center gap-2 rounded-full bg-slate-100 px-6 py-3 font-black text-red-600">
                <Unplug className="size-5" /> Déconnecter
            </button>
        </section>
    );
}

function Steps({ items, grad }: { items: ReactNode[]; grad: string }) {
    return (
        <ol className="flex flex-col gap-3">
            {items.map((it, i) => (
                <li key={i} className="flex items-start gap-3">
                    <span className={`grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br font-black text-white ${grad}`}>{i + 1}</span>
                    <span className="pt-1 text-[17px] font-bold leading-snug">{it}</span>
                </li>
            ))}
        </ol>
    );
}

function WifiSteps({ grad, host, setHost }: { grad: string; host: string; setHost: (h: string) => void }) {
    const [copied, setCopied] = useState(false);
    const [more, setMore] = useState(host !== ESP_HOST);
    const copy = async () => {
        try { await navigator.clipboard.writeText(ESP_PASS); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* pas grave */ }
    };
    return (
        <>
            <Steps grad={grad} items={[
                "Allume Néo et attends quelques secondes.",
                <>Dans les réglages Wi-Fi du téléphone, choisis le réseau <b className="whitespace-nowrap">« {ESP_SSID} »</b>.</>,
                <span className="flex flex-wrap items-center gap-2">
                    Mot de passe :
                    <code className="rounded-xl bg-emerald-50 px-3 py-1 font-mono text-lg font-black tracking-wide text-emerald-800">{ESP_PASS}</code>
                    <button onClick={copy} className="press flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-sm font-black text-slate-700">
                        {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Copié" : "Copier"}
                    </button>
                </span>,
                "Si le téléphone dit « pas d'internet, rester connecté ? », réponds Oui. Puis reviens ici.",
            ]} />
            <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <button onClick={() => setMore(!more)} className="flex w-full items-center justify-between text-sm font-black text-ink-soft">
                    Autre réseau (pour l'enseignant)
                    <ChevronDown className={`size-5 transition ${more ? "rotate-180" : ""}`} />
                </button>
                {more && (
                    <div className="mt-3 flex flex-col gap-2">
                        <div className="flex flex-wrap gap-2">
                            <button onClick={() => setHost(ESP_HOST)} className={`rounded-full px-3 py-1.5 text-sm font-bold ${host === ESP_HOST ? "bg-teal-600 text-white" : "bg-white"}`}>Réseau de Néo</button>
                            <button onClick={() => setHost("robotik-esp32.local")} className={`rounded-full px-3 py-1.5 text-sm font-bold ${host === "robotik-esp32.local" ? "bg-teal-600 text-white" : "bg-white"}`}>Wi-Fi de l'école</button>
                        </div>
                        <label className="flex flex-col gap-1">
                            <span className="text-xs font-bold text-ink-soft">Adresse de Néo (port 81)</span>
                            <input value={host} onChange={(e) => setHost(e.target.value)} className="rounded-xl border-2 border-slate-200 bg-white px-3 py-2 font-bold outline-none focus:border-teal-600" />
                        </label>
                    </div>
                )}
            </div>
            {window.location.protocol === "https:" && (
                <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-bold text-amber-900">
                    Sur la version en ligne, Chrome peut bloquer le Wi-Fi de Néo. Si ça ne marche pas : ⋮ → Paramètres du site → « Contenu non sécurisé » → Autoriser, puis recharge la page avant de changer de Wi-Fi.
                </p>
            )}
        </>
    );
}

/** Le dessin « téléphone – liaison – Néo ». */
function Link({ icon: Icon, grad }: { icon: typeof Wifi; grad: string }) {
    return (
        <div className="flex items-center justify-between gap-2 px-2 py-2">
            <span className="grid h-24 w-16 shrink-0 place-items-center rounded-2xl border-[5px] border-ink bg-gradient-to-b from-emerald-200 to-sky-300">
                <span className="text-2xl font-black text-ink">N</span>
            </span>
            <span className="h-1 flex-1 border-t-4 border-dashed border-slate-300" />
            <span className={`grid size-14 shrink-0 place-items-center rounded-full bg-gradient-to-br text-white shadow-lg ${grad}`}><Icon className="size-7" /></span>
            <span className="h-1 flex-1 border-t-4 border-dashed border-slate-300" />
            <Neo className="size-24 shrink-0" />
        </div>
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
