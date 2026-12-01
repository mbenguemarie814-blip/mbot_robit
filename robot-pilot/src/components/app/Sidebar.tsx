import { Link, useRouterState } from "@tanstack/react-router";
import {
  Bot, Settings, Sparkles, Plug
} from "lucide-react";
import { cn } from "@/lib/utils";

// Seulement les pages qui existent dans robot-pilot (les autres sont dans spark-lab)
const items = [
  { to: "/connexion", label: "Connexion", icon: Plug, color: "text-mint" },
  { to: "/robot", label: "Robot", icon: Bot, color: "text-coral" },
] as const;

export function Sidebar() {
  const path = useRouterState({ select: (s) => s.location.pathname });

  return (
    <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-border bg-sidebar/60 glass">
      <div className="px-6 py-6 flex items-center gap-2.5">
        <div className="size-9 rounded-xl grid place-items-center" style={{ background: "var(--gradient-primary)" }}>
          <Sparkles className="size-5 text-white" />
        </div>
        <div>
          <div className="font-display font-bold text-lg leading-none">Robotik</div>
          <div className="text-[11px] text-muted-foreground mt-0.5">Build • Code • Play</div>
        </div>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {items.map((it) => {
          const active = path === it.to;
          const Icon = it.icon;
          return (
            <Link
              key={it.to}
              to={it.to}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                active
                  ? "bg-accent text-accent-foreground shadow-[var(--shadow-card)]"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/40"
              )}
            >
              <span className={cn(
                "size-8 grid place-items-center rounded-lg transition-colors",
                active ? "bg-primary/20" : "bg-muted/40 group-hover:bg-muted"
              )}>
                <Icon className={cn("size-4", active ? it.color : "")} />
              </span>
              {it.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-border">
        <Link to="/connexion" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground hover:text-foreground hover:bg-accent/40">
          <Settings className="size-4" />
          Paramètres
        </Link>
      </div>
    </aside>
  );
}

export function MobileTabs() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const tabs = items;
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 glass border-t border-border">
      <div className="grid grid-cols-2">
        {tabs.map((t) => {
          const active = path === t.to;
          const Icon = t.icon;
          return (
            <Link key={t.to} to={t.to} className={cn(
              "flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium",
              active ? "text-foreground" : "text-muted-foreground"
            )}>
              <Icon className={cn("size-5", active && t.color)} />
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
