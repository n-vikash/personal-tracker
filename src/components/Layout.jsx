import { Link, useRouterState } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Toaster } from "./ui/sonner";
import {
  LayoutDashboard,
  Sparkles,
  Dumbbell,
  BookOpen,
  CalendarDays,
  BarChart3,
  LineChart,
  DatabaseBackup,
} from "lucide-react";

const NAV = [
  { to: "/", label: "Home", icon: LayoutDashboard },
  { to: "/skincare", label: "Skincare", icon: Sparkles },
  { to: "/workout", label: "Workout", icon: Dumbbell },
  { to: "/study", label: "Study", icon: BookOpen },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/insights", label: "Insights", icon: LineChart },
  { to: "/analytics", label: "Charts", icon: BarChart3 },
  { to: "/backup", label: "Backup", icon: DatabaseBackup },
];

export default function Layout({ children }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="min-h-screen pb-24 md:pb-0 md:pl-64">
      <Toaster position="top-center" theme="dark" richColors />

      {/* Sidebar (desktop) */}
      <aside className="fixed left-0 top-0 z-30 hidden h-screen w-64 flex-col gap-1 border-r border-border glass p-5 md:flex">
        <Brand />
        <nav className="mt-6 flex flex-col gap-1">
          {NAV.map((item) => (
            <NavItem key={item.to} item={item} active={isActive(pathname, item.to)} />
          ))}
        </nav>
        <p className="mt-auto text-xs text-muted-foreground">System v1.0 · Synced locally</p>
      </aside>

      {/* Mobile top brand */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border glass px-4 py-3 md:hidden">
        <Brand compact />
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-6 md:px-8 md:py-10">{children}</main>

      {/* Bottom nav (mobile) */}
      <nav className="fixed bottom-0 left-0 z-30 flex w-full items-center gap-0.5 overflow-x-auto border-t border-border glass px-1 py-2 md:hidden">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className="flex min-w-[3.25rem] flex-1 flex-col items-center gap-0.5 rounded-lg py-1 text-[9px] font-semibold transition"
              style={{ color: active ? "var(--primary)" : "var(--muted-foreground)" }}
            >
              <Icon size={19} className={active ? "glow-text" : ""} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

function isActive(pathname, to) {
  return to === "/" ? pathname === "/" : pathname.startsWith(to);
}

function NavItem({ item, active }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      className="relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition"
      style={{
        color: active ? "var(--foreground)" : "var(--muted-foreground)",
        background: active ? "linear-gradient(90deg, rgba(79,157,255,0.18), rgba(123,97,255,0.12))" : "transparent",
      }}
    >
      {active && (
        <motion.span
          layoutId="nav-glow"
          className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full"
          style={{ background: "var(--primary)", boxShadow: "0 0 12px var(--primary)" }}
        />
      )}
      <Icon size={18} className={active ? "glow-text" : ""} />
      {item.label}
    </Link>
  );
}

function Brand({ compact }) {
  return (
    <div className="flex items-center gap-2">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg neon-border animate-pulse-glow font-display text-sm font-bold text-primary">
        PL
      </div>
      <div className="min-w-0">
        <h1 className="truncate font-display text-sm font-bold tracking-wider glow-text">LIFE TRACKER</h1>
        {!compact && <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">Status System</p>}
      </div>
    </div>
  );
}
