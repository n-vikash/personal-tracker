import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, X, Flame, CalendarCheck, BarChart3 } from "lucide-react";
import Layout from "../components/Layout";
import ConfirmDay from "../components/ConfirmDay";
import ReasonSelector from "../components/ReasonSelector";
import { GlassCard, SectionTitle, ProgressRing, StatCard } from "../components/ui-kit";
import { useTrackerData } from "../lib/useTrackerData";
import {
  SKINCARE_GROUPS,
  SKINCARE_ITEMS,
  todayKey,
  fromKey,
  getSkincareStatus,
  setSkincareStatus,
  skincareCompletion,
  skincareTaskStats,
  computeStreak,
  lastNDays,
  monthKeys,
} from "../lib/tracker";

export const Route = createFileRoute("/skincare")({
  head: () => ({
    meta: [
      { title: "Skincare Tracker — Personal Life Tracker" },
      { name: "description", content: "3-state daily skincare checklist with per-task analytics and history." },
    ],
  }),
  component: SkincarePage,
});

function SkincarePage() {
  const [date, setDate] = useState(todayKey());
  const state = useTrackerData(() => ({
    streak: computeStreak((d) => skincareCompletion(d) === 100),
    history: lastNDays(14),
  }));

  // re-read for selected date
  const pct = skincareCompletion(date);
  const now = new Date();
  const month = monthKeys(now.getFullYear(), now.getMonth());

  return (
    <Layout>
      <SectionTitle sub="Mark each step Done or Not Done — saved automatically">Skincare Tracker</SectionTitle>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          type="date"
          value={date}
          max={todayKey()}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border border-border bg-[var(--input)] px-3 py-2 text-sm text-foreground"
        />
        <span className="text-sm text-muted-foreground">
          {fromKey(date).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-4 md:col-span-2">
          {SKINCARE_GROUPS.map((g) => (
            <GlassCard key={g.group}>
              <h3 className="mb-3 font-display text-sm uppercase tracking-widest text-primary">{g.group}</h3>
              <div className="space-y-2">
                {g.items.map((item) => {
                  const status = getSkincareStatus(date, item);
                  return (
                    <div
                      key={item}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
                      style={{
                        background:
                          status === "done"
                            ? "rgba(79,157,255,0.12)"
                            : status === "notdone"
                            ? "rgba(255,77,109,0.10)"
                            : "transparent",
                      }}
                    >
                      <span className={`font-semibold ${status ? "" : "text-muted-foreground"}`}>{item}</span>
                      <TriState status={status} onChange={(s) => setSkincareStatus(date, item, s)} />
                    </div>
                  );
                })}
              </div>
            </GlassCard>
          ))}
          {SKINCARE_ITEMS.some((it) => getSkincareStatus(date, it) === "notdone") && (
            <ReasonSelector tracker="skincare" date={date} label="Why were tasks missed?" />
          )}
        </div>

        <div className="space-y-4">
          <GlassCard glow className="flex flex-col items-center">
            <ProgressRing value={pct} label="Done Today" size={150} />
          </GlassCard>
          <StatCard icon={Flame} label="Perfect Streak" value={`${state.streak} days`} />
        </div>
      </div>

      {/* Per-task analytics (this month) */}
      <GlassCard className="mt-6">
        <h3 className="mb-3 flex items-center gap-2 font-display text-sm uppercase tracking-widest text-primary">
          <BarChart3 size={16} /> Task Analytics · {now.toLocaleDateString(undefined, { month: "long" })}
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {SKINCARE_ITEMS.map((item) => {
            const s = skincareTaskStats(item, month);
            return (
              <div key={item} className="rounded-xl border border-border p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-semibold">{item}</span>
                  <span className="font-display text-sm font-bold text-primary">{s.completion}%</span>
                </div>
                <div className="mb-2 h-2 overflow-hidden rounded-full bg-[rgba(255,255,255,0.07)]">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${s.completion}%`, background: "linear-gradient(90deg, var(--secondary), var(--primary))" }}
                  />
                </div>
                <div className="flex gap-4 text-xs text-muted-foreground">
                  <span className="text-primary">Done: {s.done}</span>
                  <span style={{ color: "#ff4d6d" }}>Not Done: {s.notdone}</span>
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>

      <GlassCard className="mt-6">
        <h3 className="mb-3 flex items-center gap-2 font-display text-sm uppercase tracking-widest text-primary">
          <CalendarCheck size={16} /> Recent History
        </h3>
        <div className="flex flex-wrap gap-2">
          {state.history.map((d) => {
            const p = skincareCompletion(d);
            return (
              <button
                key={d}
                onClick={() => setDate(d)}
                className="grid h-11 w-11 place-items-center rounded-lg border text-xs font-bold transition"
                style={{
                  borderColor: d === date ? "var(--primary)" : "var(--border)",
                  background: `rgba(79,157,255,${p / 130})`,
                  color: p > 50 ? "#fff" : "var(--muted-foreground)",
                }}
                title={`${p}%`}
              >
                {fromKey(d).getDate()}
              </button>
            );
          })}
        </div>
      </GlassCard>
      <ConfirmDay tracker="skincare" />
    </Layout>
  );
}

function TriState({ status, onChange }) {
  return (
    <div className="flex gap-2">
      <StatusBtn
        active={status === "done"}
        onClick={() => onChange("done")}
        color="var(--primary)"
        icon={<Check size={14} strokeWidth={3} />}
        label="Done"
      />
      <StatusBtn
        active={status === "notdone"}
        onClick={() => onChange("notdone")}
        color="#ff4d6d"
        icon={<X size={14} strokeWidth={3} />}
        label="Not Done"
      />
    </div>
  );
}

function StatusBtn({ active, onClick, color, icon, label }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold uppercase tracking-wide transition"
      style={{
        borderColor: active ? color : "var(--border)",
        background: active ? color : "transparent",
        color: active ? "#050505" : "var(--muted-foreground)",
        boxShadow: active ? `0 0 12px -2px ${color}` : "none",
      }}
    >
      {icon} {label}
    </button>
  );
}
