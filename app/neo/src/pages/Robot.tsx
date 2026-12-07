// ─── Connecter et Contrôler le vrai robot ───────────────────────────────────
// La liaison (Bluetooth, WiFi, USB) et la détection viennent de robot-pilot :
// src/lib/robot-connection.ts et src/lib/robot/.

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Bluetooth, Lightbulb, Loader2, Music2, Octagon, Usb, Wifi } from "lucide-react";
import { BigButton, Card, Neo, Page } from "@/components/ui";
import { useRobot, type ConnectionMode } from "@/hooks/use-robot";
import { go } from "@/lib/router";

const WIFI_KEY = "neo:wifi";

export function Connecter() {
    const r = useRobot();
    const [host, setHost] = useState(() => localStorage.getItem(WIFI_KEY) ?? "192.168.4.1");
    const [mode, setMode] = useState<ConnectionMode | null>(null);

    const connect = async (m: ConnectionMode) => {
        setMode(m);
        if (m === "wifi") {
            const h = host.trim().replace(/^ws:\/\//, "").replace(/\/$/, "");
            localStorage.setItem(WIFI_KEY, h);
            r.setWsUrl(`ws://${h.includes(":") ? h : `${h}:81`}`);
        }
        await r.connect(m);
    };

    if (r.isConnected && r.robot) {
        return (
            <Page title="Connecter">
                <Card className="flex flex-col items-center gap-3 text-center">
                    <div className="relative">
                        <Neo className="floaty size-36" />
                        <span className="absolute bottom-3 right-2 size-6 rounded-full border-4 border-white bg-emerald-500" />
                    </div>
                    <p className="text-2xl font-black">Robot connecté !</p>
                    <p className="font-bold text-ink-soft">{r.robot.nickname ?? r.robot.name}</p>
                    <p className="text-sm font-semibold text-ink-soft">{r.robot.via} · {r.robot.board}{r.robot.firmware ? ` · version ${r.robot.firmware}` : ""}</p>
                </Card>
                <BigButton color="bg-tile-green text-white" onClick={() => go({ page: "controler" })}>Contrôler le robot</BigButton>
                <BigButton color="bg-tile-violet text-white" onClick={() => go({ page: "projets" })}>Coder le robot</BigButton>
                <BigButton color="bg-white text-red-600" onClick={() => r.disconnect()}>Déconnecter</BigButton>
            </Page>
        );
    }

    const busy = r.isConnecting;
    const hasSerial = typeof navigator !== "undefined" && "serial" in navigator;
    const hasBle = typeof navigator !== "undefined" && "bluetooth" in navigator;

    return (
        <Page title="Connecter">
            <Card className="flex items-center gap-4">
                <Neo className="size-20 shrink-0" />
                <p className="font-bold">Choisis comment relier le robot. Allume-le d'abord !</p>
            </Card>

            {r.lastError && !busy && (
                <div className="rounded-2xl bg-red-100 px-4 py-3 font-bold text-red-800">{r.lastError}</div>
            )}
            {busy && (
                <div className="flex items-center gap-3 rounded-2xl bg-blue-100 px-4 py-3 font-bold text-blue-900">
                    <Loader2 className="size-5 animate-spin" /> {r.step ?? "Connexion…"}
                </div>
            )}

            <Card className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                    <span className="grid size-12 place-items-center rounded-2xl bg-blue-600 text-white"><Bluetooth className="size-6" /></span>
                    <div>
                        <p className="text-lg font-black">Bluetooth</p>
                        <p className="text-sm font-semibold text-ink-soft">Sans fil, depuis une tablette ou un ordinateur (Chrome).</p>
                    </div>
                </div>
                <BigButton color="bg-blue-600 text-white" disabled={busy || !hasBle} onClick={() => connect("bluetooth")}>
                    {busy && mode === "bluetooth" ? "Recherche…" : "Chercher le robot"}
                </BigButton>
                {!hasBle && <p className="text-sm font-semibold text-ink-soft">Ce navigateur ne sait pas faire le Bluetooth : utilise Chrome ou Edge.</p>}
            </Card>

            <Card className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                    <span className="grid size-12 place-items-center rounded-2xl bg-tile-teal text-white"><Wifi className="size-6" /></span>
                    <div>
                        <p className="text-lg font-black">WiFi</p>
                        <p className="text-sm font-semibold text-ink-soft">Le téléphone et le robot doivent être sur le même WiFi.</p>
                    </div>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button onClick={() => setHost("192.168.4.1")} className={`rounded-full px-3 py-1.5 text-sm font-bold ${host === "192.168.4.1" ? "bg-tile-teal text-white" : "bg-slate-100"}`}>
                        Réseau « Robotik-ESP32 »
                    </button>
                    <button onClick={() => setHost("robotik-esp32.local")} className={`rounded-full px-3 py-1.5 text-sm font-bold ${host === "robotik-esp32.local" ? "bg-tile-teal text-white" : "bg-slate-100"}`}>
                        WiFi de la box
                    </button>
                </div>
                <label className="flex flex-col gap-1">
                    <span className="text-sm font-bold text-ink-soft">Adresse du robot (port 81)</span>
                    <input value={host} onChange={(e) => setHost(e.target.value)} className="rounded-2xl border-2 border-slate-200 px-4 py-2.5 font-bold outline-none focus:border-tile-teal" />
                </label>
                <BigButton color="bg-tile-teal text-white" disabled={busy || !host.trim()} onClick={() => connect("wifi")}>
                    {busy && mode === "wifi" ? "Connexion…" : "Se connecter en WiFi"}
                </BigButton>
                {host === "192.168.4.1" && <p className="text-sm font-semibold text-ink-soft">Va d'abord dans les réglages WiFi et choisis « Robotik-ESP32 » (mot de passe robot1234).</p>}
            </Card>

            <Card className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                    <span className="grid size-12 place-items-center rounded-2xl bg-slate-700 text-white"><Usb className="size-6" /></span>
                    <div>
                        <p className="text-lg font-black">Câble USB</p>
                        <p className="text-sm font-semibold text-ink-soft">Sur ordinateur, avec Chrome ou Edge.</p>
                    </div>
                </div>
                <BigButton color="bg-slate-700 text-white" disabled={busy || !hasSerial} onClick={() => connect("webserial")}>
                    {busy && mode === "webserial" ? "Connexion…" : "Choisir le port USB"}
                </BigButton>
            </Card>
        </Page>
    );
}

export function Controler() {
    const r = useRobot();
    const [speed, setSpeed] = useState(80);
    const [led, setLed] = useState(false);
    const caps = r.robot?.caps ?? [];
    const held = useRef<string | null>(null);

    const press = (dir: "F" | "B" | "L" | "R") => { held.current = dir; r.send({ cmd: "DIR", dir }); };
    const release = () => { if (held.current) { held.current = null; r.send({ cmd: "DIR", dir: "S" }); } };

    // Les flèches du clavier marchent aussi
    useEffect(() => {
        if (!r.isConnected) return;
        const keys: Record<string, "F" | "B" | "L" | "R"> = { ArrowUp: "F", ArrowDown: "B", ArrowLeft: "L", ArrowRight: "R" };
        const down = (e: KeyboardEvent) => { const d = keys[e.key]; if (d && !e.repeat) { e.preventDefault(); press(d); } if (e.key === " ") r.send({ cmd: "STOP" }); };
        const up = (e: KeyboardEvent) => { if (keys[e.key]) release(); };
        window.addEventListener("keydown", down);
        window.addEventListener("keyup", up);
        return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [r.isConnected]);

    if (!r.isConnected) {
        return (
            <Page title="Contrôler">
                <Card className="flex flex-col items-center gap-3 text-center">
                    <Neo className="size-32" />
                    <p className="text-xl font-black">Le robot n'est pas encore relié.</p>
                    <p className="font-bold text-ink-soft">Connecte-le d'abord, puis reviens ici pour le piloter.</p>
                </Card>
                <BigButton color="bg-tile-teal text-white" onClick={() => go({ page: "connecter" })}>Connecter le robot</BigButton>
            </Page>
        );
    }

    return (
        <Page title="Contrôler" right={<span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-800">{r.robot?.nickname ?? r.robot?.name}</span>}>
            <Card className="flex flex-col items-center gap-2">
                <div className="grid grid-cols-3 gap-3">
                    <span />
                    <Pad icon={ArrowUp} label="Avancer" onPress={() => press("F")} onRelease={release} />
                    <span />
                    <Pad icon={ArrowLeft} label="Gauche" onPress={() => press("L")} onRelease={release} />
                    <button onClick={() => r.send({ cmd: "STOP" })} aria-label="Stop" className="press grid size-24 place-items-center rounded-3xl bg-red-500 text-white shadow-[0_6px_0_#b91c1c]">
                        <Octagon className="size-10 fill-white" />
                    </button>
                    <Pad icon={ArrowRight} label="Droite" onPress={() => press("R")} onRelease={release} />
                    <span />
                    <Pad icon={ArrowDown} label="Reculer" onPress={() => press("B")} onRelease={release} />
                    <span />
                </div>
                <p className="mt-1 text-sm font-bold text-ink-soft">Garde le doigt appuyé pour rouler, lâche pour t'arrêter.</p>
            </Card>

            <Card className="flex flex-col gap-2">
                <div className="flex items-center justify-between font-black"><span>Vitesse</span><span>{speed} %</span></div>
                <input
                    type="range" min={20} max={100} step={5} value={speed}
                    className="w-full accent-tile-green"
                    onChange={(e) => { const v = Number(e.target.value); setSpeed(v); r.send({ cmd: "SPD", value: v }); }}
                />
            </Card>

            <div className="grid grid-cols-2 gap-3">
                {(caps.includes("led") || caps.includes("led-color")) && (
                    <BigButton color={led ? "bg-tile-yellow text-amber-950" : "bg-white text-ink"} onClick={() => { r.send({ cmd: "LED", on: !led, color: "#00ff66" }); setLed(!led); }}>
                        <span className="flex items-center justify-center gap-2"><Lightbulb className="size-5" /> LED {led ? "allumée" : "éteinte"}</span>
                    </BigButton>
                )}
                {caps.includes("dance") && (
                    <BigButton color="bg-tile-pink text-white" onClick={() => r.send({ cmd: "DANCE" })}>
                        <span className="flex items-center justify-center gap-2"><Music2 className="size-5" /> Danser</span>
                    </BigButton>
                )}
            </div>

            {r.telemetry.distance !== undefined && (
                <Card className="flex items-center justify-between font-black">
                    <span>Distance devant le robot</span>
                    <span className="text-2xl">{r.telemetry.distance < 0 ? "—" : `${r.telemetry.distance} cm`}</span>
                </Card>
            )}
        </Page>
    );
}

function Pad({ icon: Icon, label, onPress, onRelease }: { icon: typeof ArrowUp; label: string; onPress: () => void; onRelease: () => void }) {
    return (
        <button
            aria-label={label}
            onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); onPress(); }}
            onPointerUp={onRelease}
            onPointerCancel={onRelease}
            onContextMenu={(e) => e.preventDefault()}
            className="press grid size-24 touch-none place-items-center rounded-3xl bg-tile-blue text-white shadow-[0_6px_0_#1e40af] active:bg-blue-700"
        >
            <Icon className="size-11" strokeWidth={3} />
        </button>
    );
}
