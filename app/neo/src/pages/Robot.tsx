// ─── Connecter et Contrôler le vrai robot ───────────────────────────────────
// La liaison (Bluetooth, WiFi, USB) et la détection viennent de robot-pilot :
// src/lib/robot-connection.ts et src/lib/robot/.

import { useState } from "react";
import { Bluetooth, Loader2, Usb, Wifi } from "lucide-react";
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
                {window.location.protocol === "https:" && (
                    <p className="rounded-xl bg-amber-100 px-3 py-2 text-sm font-bold text-amber-900">
                        Attention : sur la version en ligne (https), le navigateur bloque souvent le WiFi du robot.
                        Si ça ne marche pas, utilise le Bluetooth ou le câble USB, ou ouvre l'app sur l'ordinateur de la classe.
                    </p>
                )}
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
