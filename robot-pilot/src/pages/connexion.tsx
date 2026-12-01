// src/routes/connexion.tsx

import { Shell } from "@/components/app/Shell";
import { PageHeader } from "@/components/app/PageHeader";
import {
  Plug, Usb, Wifi, Cpu, CheckCircle2, Circle, Loader2, Copy, Eye, EyeOff,
  Radio, AlertTriangle, ChevronRight, Cable, Router, Smartphone,
  Info, Zap, MousePointerClick, Send, Sparkles, XCircle, Bluetooth, Bot,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useRobot, type RobotInfo, type Telemetry } from "@/hooks/use-robot";
import { browserSupport } from "@/lib/robot/transports";

type Mode = "usb" | "wifi" | "bluetooth";

const MODE_LABEL: Record<Mode, string> = { usb: "USB", wifi: "WiFi", bluetooth: "Bluetooth" };

export default function ConnexionPage() {
  const [mode, setMode] = useState<Mode>("usb");
  const [baud, setBaudLocal] = useState(115200);
  const [port, setPort] = useState(81);
  const [ssid, setSsid] = useState("Robotik-ESP32");
  const [password, setPassword] = useState("robot1234");
  const [showPwd, setShowPwd] = useState(false);
  const [wsIp, setWsIp] = useState("192.168.4.1");

  const { status, step, isConnected, isConnecting, lastError, robot, telemetry, connect, disconnect, rename, setBaud, setWsUrl } =
      useRobot();

  const handleConnect = async () => {
    let info: RobotInfo | null;
    if (mode === "usb") {
      setBaud(baud);
      info = await connect("webserial");            // le navigateur ouvre son sélecteur de port
    } else if (mode === "bluetooth") {
      info = await connect("bluetooth");            // le navigateur ouvre son sélecteur Bluetooth
    } else {
      setWsUrl(`ws://${wsIp}:${port}`);
      info = await connect("wifi");
    }
    if (info) toast.success(`${info.nickname ?? info.name} connecté en ${MODE_LABEL[mode]} !`);
  };

  const handleDisconnect = async () => {
    await disconnect();
    toast.info("Déconnecté");
  };

  return (
      <Shell title="Connexion">
        <div className="px-4 lg:px-8 py-6 max-w-[1400px] mx-auto">
          <PageHeader
              title="Connecte ton robot"
              subtitle="Branche ton robot en USB, WiFi ou Bluetooth : l'app reconnaît toute seule la carte (mBot, ESP32…)."
              icon={Plug}
              tint="from-mint to-cyan"
              actions={<StatusPill status={status} mode={mode} />}
          />

          {/* Erreur */}
          {lastError && (
              <div className="mb-4 flex items-start gap-3 p-4 rounded-2xl bg-coral/10 border border-coral/30 text-sm">
                <XCircle className="size-4 shrink-0 mt-0.5 text-coral" />
                <div>
                  <b className="text-coral">Erreur de connexion</b>
                  <p className="text-muted-foreground mt-0.5">{lastError}</p>
                  {lastError.includes("WebSerial") && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        WebSerial fonctionne uniquement sur <b>Chrome</b> ou <b>Edge</b> (pas Firefox, pas Safari).
                      </p>
                  )}
                </div>
              </div>
          )}

          <BrowserSupportBanner />

          {/* Robot détecté */}
          {robot && <DetectedRobot robot={robot} telemetry={telemetry} onRename={rename} />}

          {/* Description */}
          <div className="mb-6 rounded-2xl border border-border bg-gradient-to-br from-primary/5 via-cyan/5 to-mint/5 p-5 lg:p-6">
            <div className="flex items-start gap-3">
              <div className="size-10 rounded-xl bg-gradient-to-br from-primary to-cyan grid place-items-center shadow shrink-0">
                <Info className="size-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="font-display font-bold text-base lg:text-lg">Comment ça marche&nbsp;?</h2>
                <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                  Robotik te permet de <b className="text-foreground">piloter ton microcontrôleur</b> (ESP32-C3,
                  Arduino…) directement depuis l'application. En <b className="text-foreground">USB</b>, le
                  navigateur ouvre directement le port série via <b className="text-foreground">WebSerial</b>.
                  En <b className="text-foreground">WiFi</b>, ton navigateur se connecte en WebSocket à l'ESP32
                  qui crée son propre point d'accès.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
                  <FlowStep n={1} icon={MousePointerClick} tint="from-primary to-cyan"
                            title="Crée l'interface" desc="Glisse tes widgets dans le GUI Builder." />
                  <FlowStep n={2} icon={Plug} tint="from-cyan to-mint"
                            title="Choisis la liaison" desc="USB pour tester, WiFi pour piloter sans fil." />
                  <FlowStep n={3} icon={Send} tint="from-mint to-lemon"
                            title="Flashe l'ESP32" desc="Le code Arduino reçoit les commandes texte." />
                  <FlowStep n={4} icon={Zap} tint="from-coral to-primary"
                            title="Pilote en direct" desc="Tes gestes deviennent des actions du robot." />
                </div>

                <div className="mt-4 flex items-start gap-2 p-3 rounded-xl bg-mint/10 border border-mint/30 text-xs">
                  <Sparkles className="size-4 shrink-0 mt-0.5 text-mint" />
                  <span>
                  Astuce&nbsp;: commence en <b>USB</b> (WebSerial) pour vérifier que tout marche,
                  puis passe en <b>WiFi</b> pour libérer ton robot du câble.
                </span>
                </div>
              </div>
            </div>
          </div>

          {/* Mode picker */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <ModeCard
                active={mode === "usb"}
                onClick={() => { setMode("usb"); }}
                icon={Usb}
                tint="from-primary to-cyan"
                title="Câble USB"
                desc="mBot, Arduino, ESP32… Le navigateur ouvre le port série (WebSerial)."
                tags={["Simple", "Filaire", "Chrome/Edge"]}
            />
            <ModeCard
                active={mode === "wifi"}
                onClick={() => { setMode("wifi"); }}
                icon={Wifi}
                tint="from-mint to-lemon"
                title="WiFi"
                desc="ESP32 en point d'accès, connexion WebSocket. Sans fil."
                tags={["Sans fil", "ESP32", "WebSocket"]}
            />
            <ModeCard
                active={mode === "bluetooth"}
                onClick={() => { setMode("bluetooth"); }}
                icon={Bluetooth}
                tint="from-cyan to-primary"
                title="Bluetooth"
                desc="Module Bluetooth du mBot ou ESP32 en BLE (Web Bluetooth)."
                tags={["Sans fil", "mBot", "Chrome/Edge"]}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
            <div className="space-y-4">
              {/* Config */}
              <div className="rounded-2xl border border-border bg-card p-5">
                <SectionTitle icon={Cpu} title="Configuration matérielle" />
                <p className="text-xs text-muted-foreground mt-1 flex items-start gap-1.5">
                  <Sparkles className="size-3.5 shrink-0 mt-0.5 text-mint" />
                  Pas besoin de choisir la carte : elle est détectée automatiquement à la connexion.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  {mode === "wifi" && (
                      <>
                        <Field label="IP du robot (Access Point)">
                          <input value={wsIp} onChange={(e) => setWsIp(e.target.value)}
                                 placeholder="192.168.4.1"
                                 className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm font-mono" />
                        </Field>
                        <Field label="Port WebSocket">
                          <input type="number" value={port} onChange={(e) => setPort(+e.target.value)}
                                 className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm" />
                        </Field>
                      </>
                  )}

                  {mode === "usb" && (
                      <Field label="Vitesse (baud)">
                        <Select value={String(baud)} onChange={(v) => { setBaudLocal(Number(v)); setBaud(Number(v)); }}
                                options={["9600", "57600", "115200", "230400"]} />
                      </Field>
                  )}
                </div>

                {mode === "wifi" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                      <Field label="Nom WiFi (SSID)">
                        <div className="flex gap-2">
                          <input value={ssid} onChange={(e) => setSsid(e.target.value)}
                                 className="flex-1 h-10 px-3 rounded-xl border border-border bg-background text-sm" />
                          <button onClick={() => { navigator.clipboard?.writeText(ssid); toast.success("SSID copié"); }}
                                  className="size-10 grid place-items-center rounded-xl border border-border hover:bg-muted">
                            <Copy className="size-4" />
                          </button>
                        </div>
                      </Field>
                      <Field label="Mot de passe">
                        <div className="flex gap-2">
                          <input type={showPwd ? "text" : "password"} value={password}
                                 onChange={(e) => setPassword(e.target.value)}
                                 className="flex-1 h-10 px-3 rounded-xl border border-border bg-background text-sm" />
                          <button onClick={() => setShowPwd(!showPwd)}
                                  className="size-10 grid place-items-center rounded-xl border border-border hover:bg-muted">
                            {showPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                          </button>
                        </div>
                      </Field>
                    </div>
                )}

                <div className="flex items-center gap-2 mt-5">
                  {isConnected ? (
                      <button onClick={handleDisconnect}
                              className="px-5 h-11 rounded-xl bg-coral text-white font-semibold shadow active:scale-95 transition">
                        Déconnecter
                      </button>
                  ) : (
                      <button onClick={handleConnect} disabled={isConnecting}
                              className="px-5 h-11 rounded-xl bg-gradient-to-r from-primary to-cyan text-white font-semibold shadow-lg active:scale-95 transition inline-flex items-center gap-2 disabled:opacity-60">
                        {isConnecting ? <Loader2 className="size-4 animate-spin" /> : <Radio className="size-4" />}
                        {isConnecting ? (step ?? "Connexion…") : `Connecter en ${MODE_LABEL[mode]}`}
                      </button>
                  )}
                </div>

                {mode !== "wifi" && !isConnected && (
                    <p className="mt-3 text-xs text-muted-foreground flex items-start gap-1.5">
                      <Info className="size-3.5 shrink-0 mt-0.5 text-primary" />
                      {mode === "usb"
                          ? "Le navigateur va ouvrir une fenêtre : choisis le port de ton robot (ex. « USB Serial » / CH340 pour le mBot)."
                          : "Allume le robot (LED bleue qui clignote), puis choisis « Makeblock_LE… » dans la fenêtre Bluetooth du navigateur."}
                    </p>
                )}
              </div>

              {/* Branchement WiFi */}
              {mode === "wifi" && (
                  <div className="rounded-2xl border border-border bg-card p-5">
                    <SectionTitle icon={Cable} title="Côté ESP32-C3 — code Arduino attendu" />
                    <p className="text-xs text-muted-foreground mt-1 mb-3">
                      L'ESP32 doit créer un Access Point et ouvrir un serveur WebSocket sur le port configuré.
                    </p>
                    <pre className="text-xs bg-muted rounded-xl p-3 overflow-x-auto leading-relaxed">
{`// Protocole reçu par l'ESP32 :
// JOY:127,200\\n   → joystick x,y (0-255)
// DIR:F\\n         → avancer
// SPD:80\\n        → vitesse 80%
// LED:1,FF0000\\n  → LED rouge
// STOP\\n          → arrêt

WiFi.softAP("${ssid}", "${password}");
WebSocketsServer ws(${port});
ws.begin();
ws.onEvent(webSocketEvent);`}
                </pre>
                    <div className="mt-3 flex items-start gap-2 p-3 rounded-xl bg-lemon/15 border border-lemon/40 text-xs">
                      <AlertTriangle className="size-4 shrink-0 mt-0.5 text-lemon-foreground" />
                      <span>Connecte d'abord ton téléphone/PC au WiFi <b>{ssid}</b> avant de cliquer Connecter.</span>
                    </div>
                  </div>
              )}

              {/* Étapes */}
              <div className="rounded-2xl border border-border bg-card p-5">
                <SectionTitle icon={ChevronRight} title="Étapes" />
                <ol className="mt-3 space-y-2">
                  {(mode === "wifi" ? STEPS_WIFI : mode === "bluetooth" ? STEPS_BT : STEPS_USB).map((s, i) => (
                      <Step key={i} index={i + 1} text={s} />
                  ))}
                </ol>
              </div>
            </div>

            {/* Right: live preview */}
            <div className="space-y-4">
              <div className="rounded-2xl border border-border bg-card p-5">
                <SectionTitle icon={mode === "wifi" ? Router : mode === "bluetooth" ? Bluetooth : Usb} title="Aperçu connexion" />
                {mode === "wifi" ? (
                    <WifiPreview ssid={ssid} ip={wsIp} port={port} connected={isConnected} />
                ) : (
                    <UsbPreview connected={isConnected} bluetooth={mode === "bluetooth"} />
                )}
              </div>

              {mode === "wifi" && (
                  <div className="rounded-2xl border border-border bg-card p-5">
                    <SectionTitle icon={Smartphone} title="Sur ton téléphone" />
                    <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
                      <li>1. Va dans les réglages WiFi</li>
                      <li>2. Connecte-toi à <b className="text-foreground">{ssid}</b></li>
                      <li>3. Mot de passe : <code className="px-1.5 py-0.5 rounded bg-muted text-foreground">{password}</code></li>
                      <li>4. Reviens ici et clique <b className="text-foreground">Connecter en WiFi</b></li>
                    </ul>
                  </div>
              )}
            </div>
          </div>
        </div>
      </Shell>
  );
}

// ─── Constantes étapes ───────────────────────────────────────────────────────

const STEPS_WIFI = [
  "Flasher l'ESP32-C3 avec le code WebSocket Access Point",
  "Alimenter le robot (USB ou batterie)",
  "Connecter ton PC/téléphone au WiFi du robot",
  "Configurer l'IP (192.168.4.1) et le port (81)",
  "Cliquer « Connecter en WiFi » : le robot est reconnu automatiquement",
  "Aller sur la page Robot et piloter !",
];

const STEPS_USB = [
  "Brancher le robot (mBot, Arduino, ESP32…) au PC par câble USB",
  "Ouvrir cette page dans Chrome ou Edge (pas Firefox)",
  "Laisser la vitesse à 115200 baud (mBot et ESP32)",
  "Cliquer « Connecter en USB » et choisir le port dans la fenêtre",
  "Attendre 2 s : la carte redémarre puis est reconnue automatiquement",
  "Aller sur la page Robot et piloter !",
];

const STEPS_BT = [
  "Allumer le robot (mBot avec module Bluetooth, ou ESP32 en BLE)",
  "Activer le Bluetooth de l'ordinateur ou de la tablette",
  "Ouvrir cette page dans Chrome ou Edge",
  "Cliquer « Connecter en Bluetooth » et choisir le robot dans la liste",
  "Aller sur la page Robot et piloter !",
];

// ─── Composants UI ───────────────────────────────────────────────────────────

function ModeCard({ active, onClick, icon: Icon, tint, title, desc, tags }: {
  active: boolean; onClick: () => void; icon: React.ElementType; tint: string;
  title: string; desc: string; tags: string[];
}) {
  return (
      <button onClick={onClick}
              className={`text-left rounded-2xl border-2 p-5 transition group ${
                  active ? "border-primary bg-primary/5 shadow-lg" : "border-border bg-card hover:border-primary/40"
              }`}
      >
        <div className="flex items-start gap-4">
          <div className={`size-12 rounded-2xl bg-gradient-to-br ${tint} grid place-items-center shadow`}>
            <Icon className="size-6 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-display font-bold">{title}</h3>
              {active && <CheckCircle2 className="size-4 text-primary" />}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{desc}</p>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {tags.map((t) => (
                  <span key={t} className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{t}</span>
              ))}
            </div>
          </div>
        </div>
      </button>
  );
}

function StatusPill({ status, mode }: { status: string; mode: Mode }) {
  if (status === "connected")
    return <div className="text-xs px-3 py-1.5 rounded-full bg-mint/15 text-mint border border-mint/30 flex items-center gap-2">
      <span className="size-2 rounded-full bg-mint animate-pulse" /> Connecté ({MODE_LABEL[mode]})
    </div>;
  if (status === "connecting")
    return <div className="text-xs px-3 py-1.5 rounded-full bg-lemon/15 text-lemon-foreground border border-lemon/40 flex items-center gap-2">
      <Loader2 className="size-3 animate-spin" /> Connexion…
    </div>;
  if (status === "error")
    return <div className="text-xs px-3 py-1.5 rounded-full bg-coral/15 text-coral border border-coral/30 flex items-center gap-2">
      <XCircle className="size-3" /> Erreur
    </div>;
  return <div className="text-xs px-3 py-1.5 rounded-full bg-muted text-muted-foreground border border-border flex items-center gap-2">
    <Circle className="size-2.5" /> Non connecté
  </div>;
}

function SectionTitle({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return <div className="flex items-center gap-2 text-sm font-semibold">
    <Icon className="size-4 text-primary" /> {title}
  </div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block">
    <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">{label}</div>
    {children}
  </label>;
}

function Select({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: string[] }) {
  return (
      <select value={value} onChange={(e) => onChange(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm">
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
  );
}

function FlowStep({ n, icon: Icon, tint, title, desc }: {
  n: number; icon: React.ElementType; tint: string; title: string; desc: string;
}) {
  return (
      <div className="relative rounded-xl border border-border bg-card/70 p-3">
        <div className="absolute -top-2 -left-2 size-6 rounded-full bg-foreground text-background text-[11px] font-bold grid place-items-center shadow">
          {n}
        </div>
        <div className={`size-9 rounded-lg bg-gradient-to-br ${tint} grid place-items-center shadow mb-2`}>
          <Icon className="size-4 text-white" />
        </div>
        <div className="font-semibold text-sm">{title}</div>
        <div className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{desc}</div>
      </div>
  );
}

function Step({ index, text }: { index: number; text: string }) {
  return (
      <li className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-muted/40 transition">
        <div className="size-7 rounded-full bg-gradient-to-br from-primary to-cyan grid place-items-center text-white text-xs font-bold shrink-0">
          {index}
        </div>
        <div className="text-sm pt-0.5">{text}</div>
      </li>
  );
}

function WifiPreview({ ssid, ip, port, connected }: { ssid: string; ip: string; port: number; connected: boolean }) {
  return (
      <div className="mt-3 relative h-48 rounded-xl bg-gradient-to-br from-zinc-900 to-zinc-800 overflow-hidden grid place-items-center">
        <div className="absolute inset-0 opacity-30"
             style={{ backgroundImage: "radial-gradient(circle at 50% 100%, var(--mint) 0%, transparent 60%)" }} />
        <div className="relative flex flex-col items-center gap-2">
          <div className={`size-16 rounded-full grid place-items-center ${connected ? "bg-mint shadow-[0_0_30px_var(--mint)]" : "bg-zinc-700"}`}>
            <Wifi className={`size-7 ${connected ? "text-zinc-900" : "text-white/60"}`} />
          </div>
          <div className="text-white font-mono text-sm">{ssid}</div>
          <div className="text-[10px] text-white/60 font-mono">ws://{ip}:{port}</div>
          <div className="text-[11px] text-white/60">{connected ? "Robot en ligne 🟢" : "En attente…"}</div>
        </div>
      </div>
  );
}

function BrowserSupportBanner() {
  const s = browserSupport();
  const advice = s.ios
      ? "Sur iPhone/iPad, aucun navigateur n'a le Bluetooth ni l'USB (règle d'Apple). Installe l'app gratuite « Bluefy » et ouvre ce site dedans pour le Bluetooth."
      : s.firefox
          ? "Firefox ne gère ni le Bluetooth ni l'USB. Ouvre ce site dans Chrome ou Edge."
          : !s.secure
              ? "Page non sécurisée : ouvre-la en https:// (Vercel) ou en http://localhost, pas par une adresse IP."
              : !s.bluetooth && s.linux
                  ? "Linux : active chrome://flags/#enable-web-bluetooth puis « Relaunch » pour le Bluetooth."
                  : null;
  return (
      <div className="mb-4 flex flex-wrap items-center gap-2 p-3 rounded-2xl border border-border bg-card text-xs">
        <span className="text-muted-foreground font-semibold">Ce navigateur :</span>
        <Badge ok={s.usb} label="USB" />
        <Badge ok={s.bluetooth} label="Bluetooth" />
        <Badge ok label="WiFi" />
        {advice && <span className="basis-full text-muted-foreground mt-1">⚠️ {advice}</span>}
      </div>
  );
}

function Badge({ ok, label }: { ok: boolean; label: string }) {
  return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${ok ? "bg-mint/15 text-mint" : "bg-coral/15 text-coral"}`}>
        {ok ? "✓" : "✗"} {label}
      </span>
  );
}

function DetectedRobot({ robot, telemetry, onRename }: {
  robot: RobotInfo; telemetry: Telemetry; onRename: (name: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const save = () => { onRename(draft); setEditing(false); };
  const CAP_LABEL: Record<string, string> = {
    drive: "Moteurs", led: "LED", "led-color": "LED couleur", beep: "Buzzer", distance: "Ultrason",
    line: "Suiveur de ligne", light: "Lumière", dance: "Danse", mode: "Marche/Roule",
  };
  return (
      <div className="mb-6 rounded-2xl border-2 border-mint/40 bg-mint/5 p-5">
        <div className="flex items-start gap-4">
          <div className="size-12 rounded-2xl bg-gradient-to-br from-mint to-cyan grid place-items-center shadow shrink-0">
            <Bot className="size-6 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {editing ? (
                  <form onSubmit={(e) => { e.preventDefault(); save(); }} className="flex gap-2">
                    <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={32}
                           className="h-8 px-2 rounded-lg border border-border bg-background text-sm font-mono" />
                    <button type="submit" className="px-3 h-8 rounded-lg bg-mint text-white text-xs font-semibold">OK</button>
                  </form>
              ) : (
                  <button onClick={() => { setDraft(robot.nickname ?? ""); setEditing(true); }}
                          title="Renommer" className="font-display font-bold font-mono hover:underline decoration-dotted">
                    {robot.nickname ?? robot.name} ✏️
                  </button>
              )}
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-muted">{robot.name}</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-muted">{robot.board}</span>
              {robot.via && <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/15 text-primary">{robot.via}</span>}
              {robot.firmware && <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-muted">fw {robot.firmware}</span>}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Reconnu par : {robot.detectedBy}</p>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {robot.caps.map((c) => (
                  <span key={c} className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-mint/15 text-mint">{CAP_LABEL[c] ?? c}</span>
              ))}
            </div>
            <div className="flex flex-wrap gap-4 mt-3 text-sm">
              {telemetry.distance !== undefined && <span>📏 Distance : <b>{telemetry.distance < 0 ? "—" : `${telemetry.distance} cm`}</b></span>}
              {telemetry.line !== undefined && <span>➖ Ligne : <b>{telemetry.line}</b></span>}
              {telemetry.light !== undefined && <span>💡 Lumière : <b>{telemetry.light}</b></span>}
            </div>
          </div>
        </div>
      </div>
  );
}

function UsbPreview({ connected, bluetooth }: { connected: boolean; bluetooth: boolean }) {
  const Icon = bluetooth ? Bluetooth : Usb;
  return (
      <div className="mt-3 relative h-48 rounded-xl bg-gradient-to-br from-zinc-900 to-zinc-800 overflow-hidden grid place-items-center">
        <div className="relative flex flex-col items-center gap-2">
          <div className={`size-16 rounded-2xl grid place-items-center ${connected ? "bg-primary shadow-[0_0_30px_var(--primary)]" : "bg-zinc-700"}`}>
            <Icon className="size-7 text-white" />
          </div>
          <div className="text-white font-mono text-sm">{bluetooth ? "Web Bluetooth" : "WebSerial"}</div>
          <div className="text-[11px] text-white/60">{connected ? "Robot connecté 🟢" : bluetooth ? "Allume le robot" : "Branche le câble"}</div>
          {!connected && (
              <div className="text-[10px] text-white/40">Chrome / Edge requis</div>
          )}
        </div>
      </div>
  );
}