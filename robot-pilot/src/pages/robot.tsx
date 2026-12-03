// src/routes/robot.tsx
// Widgets de pilotage — chaque interaction envoie une vraie commande via useRobot()

import { Shell } from "@/components/app/Shell";
import { PageHeader } from "@/components/app/PageHeader";
import {
  Bot, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Gauge,
  Music, Lightbulb, Power, X, Sparkles, Plus, MoveVertical, MoveHorizontal,
  Footprints, Disc3, WifiOff, Radar, TriangleAlert, Info, Route,
} from "lucide-react";
import { useRef, useState } from "react";
import { useRobot } from "@/hooks/use-robot";
import type { AutoPhase } from "@/lib/robot/autopilot";
import { lineSensors } from "@/lib/robot/linefollow";
import { Link } from "@tanstack/react-router";



type WidgetKind =
    | "joystick" | "dpad"
    | "vthumb" | "hthumb"
    | "vbuttons" | "hbuttons"
    | "speed" | "stop"
    | "led" | "dance"
    | "mode" | "auto" | "line";

type Widget = { id: string; kind: WidgetKind };

const PALETTE: { kind: WidgetKind; label: string; tint: string }[] = [
  { kind: "joystick", label: "Joystick",         tint: "from-primary to-cyan" },
  { kind: "dpad",     label: "D-pad",            tint: "from-cyan to-mint" },
  { kind: "vthumb",   label: "Thumb vertical",   tint: "from-primary to-coral" },
  { kind: "hthumb",   label: "Thumb horizontal", tint: "from-cyan to-primary" },
  { kind: "vbuttons", label: "Boutons ↑↓",       tint: "from-coral to-lemon" },
  { kind: "hbuttons", label: "Boutons ←→",       tint: "from-lemon to-mint" },
  { kind: "speed",    label: "Vitesse",          tint: "from-mint to-cyan" },
  { kind: "stop",     label: "Bouton STOP",      tint: "from-coral to-primary" },
  { kind: "led",      label: "LED",              tint: "from-lemon to-coral" },
  { kind: "dance",    label: "Danser",           tint: "from-primary to-mint" },
  { kind: "mode",     label: "Walk / Roll",      tint: "from-cyan to-coral" },
  { kind: "auto",     label: "Pilote auto",      tint: "from-mint to-primary" },
  { kind: "line",     label: "Suivre la ligne",  tint: "from-zinc-700 to-zinc-400" },
];

function RobotCtl() {
  const [widgets, setWidgets] = useState<Widget[]>([
    { id: "w1", kind: "joystick" },
    { id: "w2", kind: "speed" },
    { id: "w3", kind: "auto" },
    { id: "w4", kind: "line" },
  ]);
  const dragKind = useRef<WidgetKind | null>(null);
  const [hover, setHover] = useState(false);
  const { isConnected, status, robot, telemetry, notice, canAuto, canLine, auto, startAuto, stopAuto } = useRobot();

  const add = (kind: WidgetKind) =>
      setWidgets((w) => [...w, { id: crypto.randomUUID(), kind }]);

  const remove = (id: string) =>
      setWidgets((w) => w.filter((x) => x.id !== id));

  return (
      <Shell title="Pilote ton robot">
        <div className="px-4 lg:px-8 py-6 max-w-[1500px] mx-auto">
          <PageHeader
              title="Construis ton pilote"
              subtitle="Glisse les commandes que tu veux dans la zone — joystick, D-pad, boutons…"
              icon={Bot}
              tint="from-coral to-lemon"
              actions={<ConnectionBadge connected={isConnected} status={status} />}
          />

          {/* Robot connecté + capteurs en direct */}
          {isConnected && robot && (
              <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-1 p-3 rounded-2xl bg-mint/10 border border-mint/30 text-sm">
                <span className="font-semibold font-mono">🤖 {robot.nickname ?? robot.name}</span>
                <span className="text-xs text-muted-foreground">{robot.name} · {robot.via}</span>
                {telemetry.distance !== undefined && (
                    <span className={telemetry.distance >= 0 && telemetry.distance < 10 ? "text-coral font-semibold" : ""}>
                      📏 {telemetry.distance < 0 ? "—" : `${telemetry.distance} cm`}
                    </span>
                )}
                {telemetry.line !== undefined && <span>➖ Ligne : <LineDots value={telemetry.line} /></span>}
                {telemetry.light !== undefined && <span>💡 {telemetry.light}</span>}
                <div className="ml-auto flex flex-wrap gap-2">
                  {canAuto && (
                      <button
                          onClick={() => (auto?.mode === "obstacle" ? stopAuto() : startAuto(undefined, "obstacle"))}
                          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-white shadow active:scale-95 transition ${
                              auto?.mode === "obstacle" ? "bg-coral" : "bg-mint"}`}
                      >
                        {auto?.mode === "obstacle" ? <Power className="size-4" /> : <Radar className="size-4" />}
                        {auto?.mode === "obstacle" ? "Arrêter le pilote auto" : "Lancer le pilote auto"}
                      </button>
                  )}
                  {canLine && (
                      <button
                          onClick={() => (auto?.mode === "line" ? stopAuto() : startAuto(undefined, "line"))}
                          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-white shadow active:scale-95 transition ${
                              auto?.mode === "line" ? "bg-coral" : "bg-zinc-700"}`}
                      >
                        {auto?.mode === "line" ? <Power className="size-4" /> : <Route className="size-4" />}
                        {auto?.mode === "line" ? "Arrêter le suivi" : "Suivre la ligne"}
                      </button>
                  )}
                </div>
              </div>
          )}

          {/* Arrêt de sécurité, reconnexion Bluetooth… */}
          {notice && (
              <div className={`mb-4 flex items-center gap-3 p-3 rounded-2xl border text-sm ${
                  notice.level === "warn" ? "bg-coral/10 border-coral/30" : "bg-cyan/10 border-cyan/30"}`}>
                {notice.level === "warn"
                    ? <TriangleAlert className="size-4 shrink-0 text-coral" />
                    : <Info className="size-4 shrink-0 text-cyan" />}
                <span>{notice.message}</span>
              </div>
          )}

          {/* Bannière si non connecté */}
          {!isConnected && (
              <div className="mb-4 flex items-center gap-3 p-4 rounded-2xl bg-lemon/10 border border-lemon/30 text-sm">
                <WifiOff className="size-4 shrink-0 text-lemon-foreground" />
                <span className="text-muted-foreground">
              Robot non connecté — les commandes seront ignorées.{" "}
                  <Link to="/connexion" className="text-primary font-semibold underline underline-offset-2">
                Aller à la page Connexion →
              </Link>
            </span>
              </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4">
            {/* Palette */}
            <div className="rounded-2xl border border-border bg-card p-4 lg:max-h-[calc(100vh-200px)] lg:overflow-y-auto">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                <Sparkles className="size-3.5" /> Widgets
              </div>
              <div className="grid grid-cols-2 gap-2">
                {PALETTE.map((p) => (
                    <button
                        key={p.kind}
                        draggable
                        onDragStart={() => (dragKind.current = p.kind)}
                        onDragEnd={() => (dragKind.current = null)}
                        onClick={() => add(p.kind)}
                        className="group rounded-xl border border-border p-2 hover:border-primary/40 cursor-grab active:cursor-grabbing transition"
                    >
                      <div className={`aspect-square rounded-lg bg-gradient-to-br ${p.tint} grid place-items-center group-hover:scale-[1.03] transition shadow`}>
                        <WidgetThumb kind={p.kind} />
                      </div>
                      <div className="text-[11px] font-semibold mt-1.5 text-center truncate">{p.label}</div>
                    </button>
                ))}
              </div>
              <div className="mt-3 text-[11px] text-muted-foreground leading-relaxed">
                Astuce : touche ou glisse un widget vers la zone à droite pour l'ajouter.
              </div>
            </div>

            {/* Drop zone */}
            <div
                onDragOver={(e) => { e.preventDefault(); setHover(true); }}
                onDragLeave={() => setHover(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setHover(false);
                  if (dragKind.current) add(dragKind.current);
                  dragKind.current = null;
                }}
                className={`relative rounded-3xl border-2 border-dashed transition min-h-[520px] p-4 lg:p-6 ${
                    hover ? "border-primary bg-primary/5" : "border-border bg-card"
                }`}
                style={{
                  backgroundImage:
                      "radial-gradient(oklch(0.6 0.05 270 / 0.18) 1px, transparent 1px)",
                  backgroundSize: "22px 22px",
                }}
            >
              {widgets.length === 0 ? (
                  <EmptyState />
              ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 auto-rows-min">
                    {widgets.map((w) => (
                        <WidgetCard key={w.id} widget={w} onRemove={() => remove(w.id)} />
                    ))}
                    <button
                        onClick={() => add("joystick")}
                        className="rounded-2xl border-2 border-dashed border-border hover:border-primary/50 hover:bg-primary/5 grid place-items-center min-h-[200px] text-muted-foreground hover:text-primary transition"
                    >
                      <div className="flex flex-col items-center gap-2">
                        <Plus className="size-6" />
                        <span className="text-xs font-semibold">Ajouter</span>
                      </div>
                    </button>
                  </div>
              )}
            </div>
          </div>
        </div>
      </Shell>
  );
}

// ─── Badge connexion ─────────────────────────────────────────────────────────

function ConnectionBadge({ connected, status }: { connected: boolean; status: string }) {
  if (connected)
    return (
        <div className="hidden sm:flex items-center gap-2 text-xs px-3 py-1.5 rounded-full bg-mint/15 text-mint border border-mint/30">
          <span className="size-2 rounded-full bg-mint animate-pulse" /> Robot connecté
        </div>
    );
  return (
      <Link to="/connexion"
            className="hidden sm:flex items-center gap-2 text-xs px-3 py-1.5 rounded-full bg-muted text-muted-foreground border border-border hover:border-primary/40 transition">
        <WifiOff className="size-3" /> {status === "error" ? "Erreur connexion" : "Non connecté"}
      </Link>
  );
}

// ─── Composants ──────────────────────────────────────────────────────────────

function EmptyState() {
  return (
      <div className="absolute inset-0 grid place-items-center pointer-events-none">
        <div className="text-center max-w-sm px-6">
          <div className="size-16 mx-auto rounded-2xl bg-gradient-to-br from-primary to-cyan grid place-items-center shadow-lg mb-4">
            <Bot className="size-8 text-white" />
          </div>
          <h3 className="font-display font-bold text-xl mb-1">Glisse un widget ici</h3>
          <p className="text-sm text-muted-foreground">
            Choisis un joystick, un D-pad ou des boutons pour piloter ton robot.
          </p>
        </div>
      </div>
  );
}

function WidgetCard({ widget, onRemove }: { widget: Widget; onRemove: () => void }) {
  const meta = PALETTE.find((p) => p.kind === widget.kind)!;
  return (
      <div className="group relative rounded-2xl border border-border bg-card p-4 shadow-sm hover:shadow-md transition">
        <div className="flex items-center justify-between mb-3">
          <div className="text-xs font-semibold text-muted-foreground">{meta.label}</div>
          <button
              onClick={onRemove}
              className="size-7 grid place-items-center rounded-full bg-muted/60 hover:bg-coral hover:text-white opacity-0 group-hover:opacity-100 transition"
              aria-label="Supprimer"
          >
            <X className="size-3.5" />
          </button>
        </div>
        <div className="grid place-items-center min-h-[180px]">
          <WidgetView kind={widget.kind} />
        </div>
      </div>
  );
}

// ─── Widget thumbnails (palette) ─────────────────────────────────────────────

function WidgetThumb({ kind }: { kind: WidgetKind }) {
  const cls = "text-white/90";
  switch (kind) {
    case "joystick":
      return <div className="size-10 rounded-full bg-white/25 grid place-items-center"><div className="size-5 rounded-full bg-white" /></div>;
    case "dpad":
      return <div className={`grid grid-cols-3 grid-rows-3 gap-0.5 ${cls}`}>
        <span /><ArrowUp className="size-3" /><span />
        <ArrowLeft className="size-3" /><span className="size-2 rounded-sm bg-white/40" /><ArrowRight className="size-3" />
        <span /><ArrowDown className="size-3" /><span />
      </div>;
    case "vthumb": return <div className="w-5 h-10 rounded-full bg-white/25 grid place-items-center"><div className="size-3 rounded-full bg-white" /></div>;
    case "hthumb": return <div className="w-10 h-5 rounded-full bg-white/25 flex items-center pl-0.5"><div className="size-3 rounded-full bg-white" /></div>;
    case "vbuttons": return <div className="flex flex-col gap-1 text-white"><ArrowUp className="size-4" /><ArrowDown className="size-4" /></div>;
    case "hbuttons": return <div className="flex gap-1 text-white"><ArrowLeft className="size-4" /><ArrowRight className="size-4" /></div>;
    case "speed": return <Gauge className="size-6 text-white" />;
    case "stop": return <Power className="size-6 text-white" />;
    case "led": return <Lightbulb className="size-6 text-white" />;
    case "dance": return <Music className="size-6 text-white" />;
    case "mode": return <div className="flex gap-0.5 text-white"><Footprints className="size-4" /><Disc3 className="size-4" /></div>;
    case "auto": return <Radar className="size-6 text-white" />;
    case "line": return <Route className="size-6 text-white" />;
  }
}

// ─── Widget views (zone active) — chaque widget envoie via useRobot ──────────

function WidgetView({ kind }: { kind: WidgetKind }) {
  switch (kind) {
    case "joystick":  return <Joystick />;
    case "dpad":      return <DPad />;
    case "vthumb":    return <Thumb vertical />;
    case "hthumb":    return <Thumb />;
    case "vbuttons":  return <ArrowPair vertical />;
    case "hbuttons":  return <ArrowPair />;
    case "speed":     return <SpeedSlider />;
    case "stop":      return <StopButton />;
    case "led":       return <LedToggle />;
    case "dance":     return <DanceButton />;
    case "mode":      return <WalkRoll />;
    case "auto":      return <AutoDrive />;
    case "line":      return <LineDrive />;
  }
}

// ─── Joystick ────────────────────────────────────────────────────────────────

function Joystick() {
  const [p, setP] = useState({ x: 0, y: 0 });
  const ref = useRef<HTMLDivElement>(null);
  const { send } = useRobot();
  const lastSent = useRef<{ x: number; y: number }>({ x: 127, y: 127 });

  const move = (e: React.PointerEvent) => {
    if (!ref.current || (e.buttons !== 1 && e.pointerType === "mouse")) return;
    const r = ref.current.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const max = r.width / 2 - 24;
    const d = Math.hypot(dx, dy);
    if (d > max) { dx = (dx / d) * max; dy = (dy / d) * max; }
    setP({ x: dx, y: dy });

    // Normalise 0-255 (centre = 127)
    const nx = Math.round(((dx / max) + 1) * 127.5);
    const ny = Math.round(((dy / max) + 1) * 127.5);

    // Throttle : n'envoie que si changement significatif
    if (Math.abs(nx - lastSent.current.x) > 3 || Math.abs(ny - lastSent.current.y) > 3) {
      send({ cmd: "JOY", x: nx, y: ny });
      lastSent.current = { x: nx, y: ny };
    }
  };

  const release = () => {
    setP({ x: 0, y: 0 });
    send({ cmd: "JOY", x: 127, y: 127 }); // centre = stop
    lastSent.current = { x: 127, y: 127 };
  };

  return (
      <div
          ref={ref}
          onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); move(e); }}
          onPointerMove={move}
          onPointerUp={release}
          onPointerCancel={release}   // tactile interrompu (notification, geste système) → stop
          className="size-40 rounded-full bg-zinc-700/90 grid place-items-center relative touch-none cursor-grab active:cursor-grabbing"
      >
        <div className="size-28 rounded-full bg-zinc-500/60" />
        <div
            className="absolute size-12 rounded-full bg-white shadow-xl transition-transform"
            style={{ transform: `translate(${p.x}px, ${p.y}px)` }}
        />
      </div>
  );
}

// ─── D-Pad ───────────────────────────────────────────────────────────────────

function DPad() {
  const { send } = useRobot();
  return (
      <div className="grid grid-cols-3 grid-rows-3 gap-1.5">
        <span /><PadBtn icon={ArrowUp}    onPress={() => send({ cmd: "DIR", dir: "F" })} onRelease={() => send({ cmd: "DIR", dir: "S" })} /><span />
        <PadBtn icon={ArrowLeft}          onPress={() => send({ cmd: "DIR", dir: "L" })} onRelease={() => send({ cmd: "DIR", dir: "S" })} />
        <button className="size-12 rounded-lg bg-zinc-600/70" />
        <PadBtn icon={ArrowRight}         onPress={() => send({ cmd: "DIR", dir: "R" })} onRelease={() => send({ cmd: "DIR", dir: "S" })} />
        <span /><PadBtn icon={ArrowDown} onPress={() => send({ cmd: "DIR", dir: "B" })} onRelease={() => send({ cmd: "DIR", dir: "S" })} /><span />
      </div>
  );
}

function PadBtn({ icon: Icon, onPress, onRelease }: {
  icon: React.ElementType;
  onPress: () => void;
  onRelease: () => void;
}) {
  return (
      <button
          onPointerDown={onPress}
          onPointerUp={onRelease}
          onPointerLeave={onRelease}
          className="size-12 rounded-lg bg-zinc-700 hover:bg-zinc-600 active:scale-95 grid place-items-center text-white transition"
      >
        <Icon className="size-5" />
      </button>
  );
}

// ─── Thumb ───────────────────────────────────────────────────────────────────

function Thumb({ vertical = false }: { vertical?: boolean }) {
  const [v, setV] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const { send } = useRobot();

  const move = (e: React.PointerEvent) => {
    if (!ref.current || (e.buttons !== 1 && e.pointerType === "mouse")) return;
    const r = ref.current.getBoundingClientRect();
    if (vertical) {
      const c = r.top + r.height / 2;
      const max = r.height / 2 - 22;
      const val = Math.max(-max, Math.min(max, e.clientY - c));
      setV(val);
      const ny = Math.round(((val / max) + 1) * 127.5);
      send({ cmd: "JOY", x: 127, y: ny });
    } else {
      const c = r.left + r.width / 2;
      const max = r.width / 2 - 22;
      const val = Math.max(-max, Math.min(max, e.clientX - c));
      setV(val);
      const nx = Math.round(((val / max) + 1) * 127.5);
      send({ cmd: "JOY", x: nx, y: 127 });
    }
  };

  return (
      <div
          ref={ref}
          onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); move(e); }}
          onPointerMove={move}
          onPointerUp={() => { setV(0); send({ cmd: "JOY", x: 127, y: 127 }); }}
          onPointerCancel={() => { setV(0); send({ cmd: "JOY", x: 127, y: 127 }); }}
          className={`relative bg-primary rounded-full grid place-items-center touch-none ${vertical ? "w-16 h-40" : "w-40 h-16"}`}
      >
        <div className={`bg-primary-foreground/30 rounded-full ${vertical ? "w-10 h-32" : "w-32 h-10"}`} />
        <div
            className="absolute size-10 rounded-full bg-white shadow-lg transition-transform"
            style={{ transform: vertical ? `translateY(${v}px)` : `translateX(${v}px)` }}
        />
      </div>
  );
}

// ─── Arrow Pair ──────────────────────────────────────────────────────────────

function ArrowPair({ vertical = false }: { vertical?: boolean }) {
  const { send } = useRobot();
  const Up = vertical ? ArrowUp : ArrowLeft;
  const Dn = vertical ? ArrowDown : ArrowRight;
  const dirUp: "F" | "L" = vertical ? "F" : "L";
  const dirDn: "B" | "R" = vertical ? "B" : "R";
  return (
      <div className={`flex gap-3 ${vertical ? "flex-col" : ""}`}>
        <button
            onPointerDown={() => send({ cmd: "DIR", dir: dirUp })}
            onPointerUp={() => send({ cmd: "DIR", dir: "S" })}
            onPointerLeave={() => send({ cmd: "DIR", dir: "S" })}
            className="size-16 rounded-2xl bg-coral text-white grid place-items-center active:scale-95 shadow"
        >
          <Up className="size-7" />
        </button>
        <button
            onPointerDown={() => send({ cmd: "DIR", dir: dirDn })}
            onPointerUp={() => send({ cmd: "DIR", dir: "S" })}
            onPointerLeave={() => send({ cmd: "DIR", dir: "S" })}
            className="size-16 rounded-2xl bg-cyan text-white grid place-items-center active:scale-95 shadow"
        >
          <Dn className="size-7" />
        </button>
        {!vertical && <MoveHorizontal className="hidden" />}
        {vertical && <MoveVertical className="hidden" />}
      </div>
  );
}

// ─── Speed Slider ────────────────────────────────────────────────────────────

function SpeedSlider() {
  const [v, setV] = useState(60);
  const { send } = useRobot();
  return (
      <div className="w-full px-2">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold inline-flex items-center gap-1.5"><Gauge className="size-4" /> Vitesse</span>
          <span className="text-sm font-bold">{v}%</span>
        </div>
        <input
            type="range" min="0" max="100" value={v}
            onChange={(e) => {
              const val = +e.target.value;
              setV(val);
              send({ cmd: "SPD", value: val });
            }}
            className="w-full accent-[var(--cyan)]"
        />
        <div className="h-2 mt-2 rounded-full bg-muted overflow-hidden">
          <div className="h-full rounded-full transition-all" style={{ width: `${v}%`, background: "var(--gradient-primary)" }} />
        </div>
      </div>
  );
}

// ─── Stop Button ─────────────────────────────────────────────────────────────

function StopButton() {
  const { send } = useRobot();
  return (
      <button
          onClick={() => send({ cmd: "STOP" })}
          className="size-24 rounded-full bg-coral text-white font-display font-bold text-lg shadow-lg active:scale-95 transition"
      >
        STOP
      </button>
  );
}

// ─── Dance Button ────────────────────────────────────────────────────────────

function DanceButton() {
  const { send } = useRobot();
  return (
      <button
          onClick={() => send({ cmd: "DANCE" })}
          className="flex flex-col items-center gap-2 px-6 py-4 rounded-2xl bg-primary text-white font-bold shadow-lg active:scale-95 transition"
      >
        <Music className="size-7" />
        <span className="text-sm">Danser</span>
      </button>
  );
}

// ─── LED Toggle ──────────────────────────────────────────────────────────────

function LedToggle() {
  const [on, setOn] = useState(false);
  const [color, setColor] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const { send } = useRobot();

  const COLORS = [
    { name: "Rouge",  value: "#ef4444" },
    { name: "Orange", value: "#f97316" },
    { name: "Jaune",  value: "#facc15" },
    { name: "Vert",   value: "#22c55e" },
    { name: "Cyan",   value: "#06b6d4" },
    { name: "Bleu",   value: "#3b82f6" },
    { name: "Violet", value: "#a855f7" },
    { name: "Rose",   value: "#ec4899" },
  ];

  const handleClick = () => {
    if (on) {
      setOn(false);
      send({ cmd: "LED", on: false });
      return;
    }
    if (!color) { setPicking(true); return; }
    setOn(true);
    send({ cmd: "LED", on: true, color });
  };

  if (picking) {
    return (
        <div className="flex flex-col items-center gap-3 w-full">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Choisis une couleur</div>
          <div className="grid grid-cols-4 gap-2">
            {COLORS.map((c) => (
                <button key={c.value}
                        onClick={() => {
                          setColor(c.value);
                          setPicking(false);
                          setOn(true);
                          send({ cmd: "LED", on: true, color: c.value });
                        }}
                        className="size-10 rounded-full shadow-md hover:scale-110 active:scale-95 transition border-2 border-white/20"
                        style={{ background: c.value, boxShadow: `0 0 12px ${c.value}80` }}
                        aria-label={c.name} title={c.name}
                />
            ))}
          </div>
          <button onClick={() => setPicking(false)} className="text-[11px] text-muted-foreground hover:text-foreground underline">Annuler</button>
        </div>
    );
  }

  return (
      <div className="flex flex-col items-center gap-3">
        <button onClick={handleClick} className="flex flex-col items-center gap-3">
          <div className="size-16 rounded-full grid place-items-center transition"
               style={on && color ? { background: color, boxShadow: `0 0 30px ${color}` } : undefined}>
            <div className={`size-16 rounded-full grid place-items-center ${on ? "" : "bg-muted"}`}>
              <Lightbulb className={`size-7 ${on ? "text-white drop-shadow" : "text-muted-foreground"}`} />
            </div>
          </div>
          <span className="text-xs font-semibold">{on ? "Allumée" : "Éteinte"}</span>
        </button>
        {color && (
            <button onClick={() => setPicking(true)} className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5">
              <span className="size-3 rounded-full border border-border" style={{ background: color }} />
              Changer la couleur
            </button>
        )}
      </div>
  );
}

// ─── Walk / Roll ─────────────────────────────────────────────────────────────

function WalkRoll() {
  const [mode, setMode] = useState<"walk" | "roll">("walk");
  const { send } = useRobot();

  const switchMode = (m: "walk" | "roll") => {
    setMode(m);
    send({ cmd: "MODE", mode: m });
  };

  return (
      <div className="flex flex-col items-center gap-3">
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Mode</div>
        <div className="flex gap-2">
          <button onClick={() => switchMode("walk")}
                  className={`flex flex-col items-center gap-1 px-5 py-3 rounded-2xl font-display font-bold shadow-lg active:scale-95 transition border-2 ${
                      mode === "walk" ? "bg-primary text-white border-primary shadow-[0_0_25px_var(--primary)]"
                          : "bg-card text-foreground border-border hover:border-primary/50"
                  }`}>
            <Footprints className="size-6" />
            <span className="text-xs tracking-wide">WALK</span>
          </button>
          <button onClick={() => switchMode("roll")}
                  className={`flex flex-col items-center gap-1 px-5 py-3 rounded-2xl font-display font-bold shadow-lg active:scale-95 transition border-2 ${
                      mode === "roll" ? "bg-cyan text-white border-cyan shadow-[0_0_25px_var(--cyan)]"
                          : "bg-card text-foreground border-border hover:border-cyan/50"
                  }`}>
            <Disc3 className="size-6" />
            <span className="text-xs tracking-wide">ROLL</span>
          </button>
        </div>
        <div className="text-[11px] text-muted-foreground">
          {mode === "walk" ? "Marche bipède 🦿" : "Roulement rapide 🛞"}
        </div>
      </div>
  );
}
// ─── Pilote automatique (évitement d'obstacles) ─────────────────────────────

const PHASES: Record<AutoPhase, { label: string; color: string }> = {
  cruise: { label: "🚗 Tout droit", color: "text-mint" },
  avoid:  { label: "↪️ Contourne l'obstacle", color: "text-lemon-foreground" },
  pass:   { label: "➡️ Passe à côté", color: "text-cyan" },
  return: { label: "↩️ Reprend sa direction", color: "text-primary" },
  rescue: { label: "⛔ Trop près ! Marche arrière", color: "text-coral" },
  line:     { label: "⬆️ Sur la ligne", color: "text-mint" },
  left:     { label: "⬅️ Corrige à gauche", color: "text-cyan" },
  right:    { label: "➡️ Corrige à droite", color: "text-cyan" },
  search:   { label: "🔍 Cherche la ligne", color: "text-lemon-foreground" },
  lost:     { label: "❓ Ligne perdue : repose-moi dessus", color: "text-coral" },
  obstacle: { label: "✋ Obstacle sur la piste : j'attends", color: "text-coral" },
  blind:  { label: "🙈 Capteur muet : arrêt", color: "text-muted-foreground" },
};

function AutoDrive() {
  const { isConnected, canAuto, auto, telemetry, startAuto, stopAuto, setAutoOptions } = useRobot();
  const [avoidCm, setAvoidCm] = useState(auto?.options.avoidCm ?? 35);

  if (!isConnected) return <p className="text-xs text-muted-foreground text-center">Connecte un robot pour l'activer.</p>;
  if (!canAuto) return <p className="text-xs text-muted-foreground text-center">Ce robot n'a pas de capteur de distance.</p>;

  const running = auto?.mode === "obstacle";
  const phase = running ? PHASES[auto.phase] : null;
  const d = telemetry.distance;

  return (
      <div className="flex flex-col items-center gap-3 w-full px-2">
        <button
            onClick={() => (running ? stopAuto() : startAuto({ avoidCm }))}
            className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-display font-bold text-white shadow-lg active:scale-95 transition ${
                running ? "bg-coral" : "bg-mint"}`}
        >
          {running ? <Power className="size-5" /> : <Radar className="size-5" />}
          {running ? "Arrêter" : "Conduite auto"}
        </button>

        <div className="text-sm font-semibold min-h-5">
          {phase ? <span className={phase.color}>{phase.label}</span>
                 : <span className="text-muted-foreground">À l'arrêt</span>}
        </div>
        <div className="text-xs text-muted-foreground">
          📏 {d === undefined ? "—" : d <= 0 || d >= 400 ? "rien devant" : `${d} cm`}
          {running && auto && <> · 🧱 {auto.avoided} obstacle{auto.avoided > 1 ? "s" : ""} contourné{auto.avoided > 1 ? "s" : ""}</>}
        </div>

        <label className="w-full text-xs">
          <div className="flex justify-between mb-1">
            <span>Contourner à</span><span className="font-bold">{avoidCm} cm</span>
          </div>
          <input
              type="range" min="20" max="60" step="5" value={avoidCm}
              onChange={(e) => {
                const v = +e.target.value;
                setAvoidCm(v);
                setAutoOptions({ avoidCm: v });
              }}
              className="w-full accent-[var(--mint)]"
          />
        </label>
        <div className="text-[11px] text-muted-foreground text-center">
          Touche le joystick ou STOP pour reprendre la main.
        </div>
      </div>
  );
}

// ─── Suivi de ligne ──────────────────────────────────────────────────────────

/** Les 2 capteurs du suiveur de ligne : ⚫ = sur le noir, ⚪ = sur le blanc. */
function LineDots({ value, big = false }: { value?: number; big?: boolean }) {
  const s = lineSensors(value);
  const dot = (black: boolean | undefined, label: string) => (
      <span title={`${label} : ${black === undefined ? "?" : black ? "sur le noir" : "sur le blanc"}`}
            className={`inline-block rounded-full border-2 border-zinc-500 align-middle ${big ? "size-10" : "size-3.5"} ${
                black === undefined ? "bg-muted" : black ? "bg-zinc-900" : "bg-white"}`} />
  );
  return <span className={`inline-flex ${big ? "gap-3" : "gap-1"}`}>{dot(s?.[0], "Gauche")}{dot(s?.[1], "Droite")}</span>;
}

function LineDrive() {
  const { isConnected, canLine, auto, telemetry, startAuto, stopAuto, setAutoOptions } = useRobot();
  const [speed, setSpeed] = useState(Math.round((auto?.options.lineSpeed ?? 0.6) * 100));

  if (!isConnected) return <p className="text-xs text-muted-foreground text-center">Connecte un robot pour l'activer.</p>;
  if (!canLine) return <p className="text-xs text-muted-foreground text-center">Ce robot n'a pas de suiveur de ligne.</p>;

  const running = auto?.mode === "line";
  const phase = running ? PHASES[auto.phase] : null;

  return (
      <div className="flex flex-col items-center gap-3 w-full px-2">
        <LineDots value={telemetry.line} big />
        <button
            onClick={() => (running ? stopAuto() : startAuto({ lineSpeed: speed / 100 }, "line"))}
            className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-display font-bold text-white shadow-lg active:scale-95 transition ${
                running ? "bg-coral" : "bg-zinc-700"}`}
        >
          {running ? <Power className="size-5" /> : <Route className="size-5" />}
          {running ? "Arrêter" : "Suivre la ligne"}
        </button>
        <div className="text-sm font-semibold min-h-5 text-center">
          {phase ? <span className={phase.color}>{phase.label}</span>
                 : <span className="text-muted-foreground">Pose le robot sur une ligne noire</span>}
        </div>
        <label className="w-full text-xs">
          <div className="flex justify-between mb-1">
            <span>Vitesse sur la ligne</span><span className="font-bold">{speed} %</span>
          </div>
          <input
              type="range" min="30" max="100" step="10" value={speed}
              onChange={(e) => {
                const v = +e.target.value;
                setSpeed(v);
                setAutoOptions({ lineSpeed: v / 100 });
              }}
              className="w-full accent-zinc-700"
          />
        </label>
        <div className="text-[11px] text-muted-foreground text-center">
          Ligne noire d'environ 2 cm sur fond blanc. Si le robot sort dans les virages, baisse la vitesse.
        </div>
      </div>
  );
}

export default RobotCtl;
