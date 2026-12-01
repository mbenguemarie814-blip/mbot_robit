import { Sidebar, MobileTabs } from "./Sidebar";
import { Bell, Battery, Wifi } from "lucide-react";

export function Shell({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <div className="min-h-screen flex w-full">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-border glass sticky top-0 z-30 flex items-center px-4 lg:px-8 gap-4">
          <div className="flex-1 min-w-0">
            {title && <h1 className="font-display font-semibold text-lg truncate">{title}</h1>}
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs px-3 py-1.5 rounded-full bg-mint/15 text-mint border border-mint/30">
            <Wifi className="size-3.5" />
            <span className="font-medium">Robot connecté</span>
            <span className="opacity-60">•</span>
            <Battery className="size-3.5" />
            <span>85%</span>
          </div>
          <button className="size-9 grid place-items-center rounded-full bg-muted/50 hover:bg-muted relative">
            <Bell className="size-4" />
            <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-coral" />
          </button>
          <div className="size-9 rounded-full bg-gradient-to-br from-primary to-cyan grid place-items-center text-sm font-bold text-white">
            L
          </div>
        </header>
        <main className="flex-1 pb-20 lg:pb-0">{children}</main>
        <MobileTabs />
      </div>
    </div>
  );
}
