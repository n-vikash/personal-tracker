import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Sparkles, Dumbbell, BookOpen, X, Clock, Flame, Star } from "lucide-react";
import Layout from "../components/Layout";
import { GlassCard, SectionTitle, StatCard } from "../components/ui-kit";
import { useTrackerData } from "../lib/useTrackerData";
import {
  toKey,
  todayKey,
  fromKey,
  DAYS,
  dayName,
  getStudy,
  studyMinutesByDate,
  getSkincareStatus,
  getReason,
  SKINCARE_GROUPS,
  SKINCARE_ITEMS,
  skincareCompletion,
  monthKeys,
  studyStreak,
  skincareStreak,
  workoutStreak,
  workoutDayStatus,
  workoutScheduleFor,
  getWorkoutExDay,
  workoutExAnalytics,
  WORKOUT_DAY_TITLE,
  STUDY_CATEGORIES,
  studyByCategory,
  studyCategoryColor,
  mostStudiedCategory,
} from "../lib/tracker";

export const Route = createFileRoute("/calendar")({
  head: () => ({
    meta: [
      { title: "Calendar — Personal Life Tracker" },
      { name: "description", content: "Tabbed monthly calendars for study, skincare and workout activity." },
    ],
  }),
  component: CalendarPage,
});

const TABS = [
  { key: "study", label: "Study", icon: BookOpen },
  { key: "skincare", label: "Skincare", icon: Sparkles },
  { key: "workout", label: "Workout", icon: Dumbbell },
];

const WORKOUT_COLORS: Record<string, string> = {
  completed: "#4ade80",
  partial: "#fbbf24",
  missed: "#ff4d6d",
  rest: "#4F9DFF",
  active: "#7B61FF",
};
const WORKOUT_LABELS: Record<string, string> = {
  completed: "All Completed",
  partial: "Some Completed",
  missed: "None Completed",
  rest: "Rest Day",
  active: "Active Recovery",
};

function CalendarPage() {
  const [tab, setTab] = useState("study");
  const [cursor, setCursor] = useState(new Date());
  const [selected, setSelected] = useState<string | null>(null);
  useTrackerData(() => getStudy());

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1);
  const startPad = first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < startPad; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(toKey(new Date(year, month, d)));
  const monthDates = monthKeys(year, month);

  return (
    <Layout>
      <SectionTitle sub="One tracker at a time — tap a date for details">Calendar</SectionTitle>

      {/* Sticky tabs */}
      <div className="sticky top-14 z-20 mb-5 md:top-2">
        <div className="glass flex gap-1 rounded-2xl border border-border p-1.5">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className="relative flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-bold uppercase tracking-wider transition"
                style={{ color: active ? "#050505" : "var(--muted-foreground)" }}
              >
                {active && (
                  <motion.span
                    layoutId="cal-tab"
                    className="absolute inset-0 rounded-xl"
                    style={{ background: "linear-gradient(90deg, var(--secondary), var(--primary))", boxShadow: "0 0 16px -2px var(--primary)" }}
                  />
                )}
                <span className="relative flex items-center gap-1.5">
                  <Icon size={16} /> {t.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {tab === "study" && <StudyAnalytics dates={monthDates} />}
      {tab === "skincare" && <SkincareAnalytics dates={monthDates} />}
      {tab === "workout" && <WorkoutAnalytics dates={monthDates} />}

      <GlassCard>
        <div className="mb-4 flex items-center justify-between">
          <button onClick={() => setCursor(new Date(year, month - 1, 1))} className="rounded-lg border border-border p-2 text-primary">
            <ChevronLeft size={18} />
          </button>
          <h3 className="font-display text-lg font-bold glow-text">
            {cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
          </h3>
          <button onClick={() => setCursor(new Date(year, month + 1, 1))} className="rounded-lg border border-border p-2 text-primary">
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[10px] uppercase tracking-widest text-muted-foreground">
          {DAYS.map((d) => (
            <div key={d}>{d.slice(0, 1)}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((key, i) => {
            if (!key) return <div key={i} />;
            const color = cellColor(tab, key);
            const isToday = key === todayKey();
            return (
              <motion.button
                key={key}
                whileTap={{ scale: 0.9 }}
                onClick={() => setSelected(key)}
                className="relative flex aspect-square flex-col items-center justify-center rounded-xl border text-sm font-semibold transition"
                style={{
                  borderColor: isToday ? "var(--secondary)" : color ? color : "var(--border)",
                  background: color ? hexA(color, 0.18) : "transparent",
                  boxShadow: color ? `0 0 12px -3px ${color}` : "none",
                }}
              >
                <span style={{ color: color || "var(--muted-foreground)" }}>{fromKey(key).getDate()}</span>
              </motion.button>
            );
          })}
        </div>
        <Legend tab={tab} />
      </GlassCard>

      <DetailModal tab={tab} date={selected} onClose={() => setSelected(null)} />
    </Layout>
  );
}

// ---- per-tab cell color ----
function cellColor(tab, key) {
  if (tab === "study") return studyMinutesByDate(key) > 0 ? "#4ade80" : null;
  if (tab === "skincare") {
    const pct = skincareCompletion(key);
    const anyNotDone = SKINCARE_ITEMS.some((it) => getSkincareStatus(key, it) === "notdone");
    if (pct === 100) return "#4ade80";
    if (anyNotDone && pct === 0) return "#ff4d6d";
    if (SKINCARE_ITEMS.some((it) => getSkincareStatus(key, it))) return "#fbbf24";
    return null;
  }
  const st = workoutDayStatus(key);
  return st ? WORKOUT_COLORS[st] : null;
}

function hexA(color, a) {
  if (color.startsWith("var")) return `rgba(79,157,255,${a})`;
  const c = color.replace("#", "");
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

// ---- analytics blocks ----
function StudyAnalytics({ dates }) {
  const d = useTrackerData(() => {
    const total = dates.reduce((s, k) => s + studyMinutesByDate(k), 0);
    const active = dates.filter((k) => studyMinutesByDate(k) > 0).length;
    const byCat = studyByCategory(dates) as Record<string, number>;
    const grand = Object.values(byCat).reduce((s, n) => s + n, 0) || 1;
    const elapsed = dates.filter((k) => k <= todayKey()).length || dates.length;
    return {
      total,
      active,
      streak: studyStreak(),
      topCat: mostStudiedCategory(dates),
      avg: Math.round(total / elapsed),
      byCat,
      grand,
    };
  });
  return (
    <div className="mb-5 space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard icon={Clock} label="Total Hours" value={`${Math.round((d.total / 60) * 10) / 10}h`} accent="#4ade80" />
        <StatCard icon={Flame} label="Streak" value={`${d.streak}d`} />
        <StatCard icon={BookOpen} label="Active Days" value={d.active} accent="#4ade80" />
        <StatCard icon={Star} label="Top Category" value={d.topCat} accent="var(--secondary)" />
      </div>
      <GlassCard>
        <h3 className="mb-3 font-display text-xs uppercase tracking-widest text-primary">Learning Distribution</h3>
        {d.grand <= 1 ? (
          <p className="text-sm text-muted-foreground">No study logged this month.</p>
        ) : (
          <div className="space-y-3">
            {STUDY_CATEGORIES.map((c) => {
              const mins = d.byCat[c.key] || 0;
              if (!mins) return null;
              return (
                <div key={c.key}>
                  <div className="mb-1 flex justify-between text-sm font-semibold">
                    <span style={{ color: c.color }}>{c.key}</span>
                    <span className="text-muted-foreground">{Math.round((mins / 60) * 10) / 10}h</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[rgba(255,255,255,0.07)]">
                    <div className="h-full rounded-full" style={{ width: `${(mins / d.grand) * 100}%`, background: c.color, boxShadow: `0 0 8px ${c.color}` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <p className="mt-3 text-xs text-muted-foreground">Avg daily this month: {Math.round((d.avg / 60) * 10) / 10}h</p>
      </GlassCard>
    </div>
  );
}

function SkincareAnalytics({ dates }) {
  const d = useTrackerData(() => {
    const completed = dates.filter((k) => skincareCompletion(k) === 100).length;
    const missed = dates.filter((k) => SKINCARE_ITEMS.some((it) => getSkincareStatus(k, it) === "notdone")).length;
    let done = 0;
    let nd = 0;
    for (const k of dates)
      for (const it of SKINCARE_ITEMS) {
        const s = getSkincareStatus(k, it);
        if (s === "done") done++;
        else if (s === "notdone") nd++;
      }
    const consistency = done + nd ? Math.round((done / (done + nd)) * 100) : 0;
    return { completed, missed, consistency, streak: skincareStreak() };
  });
  return (
    <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
      <StatCard icon={Sparkles} label="Consistency" value={`${d.consistency}%`} accent="var(--secondary)" />
      <StatCard icon={Sparkles} label="Completed" value={d.completed} accent="#4ade80" />
      <StatCard icon={X} label="Missed" value={d.missed} accent="#ff4d6d" />
      <StatCard icon={Flame} label="Streak" value={`${d.streak}d`} />
    </div>
  );
}

function WorkoutAnalytics({ dates }) {
  const d = useTrackerData(() => ({ ...workoutExAnalytics(dates), streak: workoutStreak() }));
  return (
    <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
      <StatCard icon={Dumbbell} label="Workout Days" value={d.workoutDays} accent="var(--primary)" />
      <StatCard icon={BookOpen} label="Rest" value={d.restDays} accent="#4F9DFF" />
      <StatCard icon={X} label="Active Recovery" value={d.activeDays} accent="#7B61FF" />
      <StatCard icon={Flame} label="Streak" value={`${d.streak}d`} />
    </div>
  );
}

function Legend({ tab }) {
  const items =
    tab === "study"
      ? [["Studied", "#4ade80"], ["No Study", "var(--border)"]]
      : tab === "skincare"
      ? [["All Done", "#4ade80"], ["Partial", "#fbbf24"], ["Missed", "#ff4d6d"]]
      : [["All", "#4ade80"], ["Some", "#fbbf24"], ["None", "#ff4d6d"], ["Rest", "#4F9DFF"], ["Active", "#7B61FF"]];
  return (
    <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
      {items.map(([label, color]) => (
        <span key={label} className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full" style={{ background: color, boxShadow: `0 0 6px ${color}` }} /> {label}
        </span>
      ))}
    </div>
  );
}

// ---- detail modal ----
function DetailModal({ tab, date, onClose }) {
  return (
    <AnimatePresence>
      {date && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-end p-0 sm:place-items-center sm:p-4"
          style={{ background: "rgba(3,5,12,0.7)", backdropFilter: "blur(4px)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="glass neon-border w-full max-w-md rounded-t-3xl p-6 sm:rounded-2xl"
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-base font-bold uppercase tracking-wider glow-text">
                {fromKey(date).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
              </h3>
              <button onClick={onClose} className="text-muted-foreground hover:text-primary">
                <X size={20} />
              </button>
            </div>
            {tab === "study" && <StudyDetail date={date} />}
            {tab === "skincare" && <SkincareDetail date={date} />}
            {tab === "workout" && <WorkoutDetail date={date} />}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function StudyDetail({ date }) {
  const sessions = getStudy().filter((s) => s.date === date);
  if (sessions.length === 0) return <p className="text-sm text-muted-foreground">No study sessions logged.</p>;
  return (
    <div className="space-y-3">
      {sessions.map((s) => {
        const color = studyCategoryColor(s.category);
        return (
          <div key={s.id} className="rounded-xl border border-border p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color }}>{s.category}</span>
              <span className="rounded-md px-2 py-0.5 text-xs font-bold" style={{ background: `${color}22`, color }}>
                {Math.round((s.minutes / 60) * 10) / 10}h
              </span>
            </div>
            <p className="mt-1 font-semibold">{s.topic}</p>
            {s.notes && <p className="mt-1 text-sm text-muted-foreground">{s.notes}</p>}
          </div>
        );
      })}
    </div>
  );
}

function SkincareDetail({ date }) {
  const reason = getReason("skincare", date);
  return (
    <div className="space-y-4">
      {SKINCARE_GROUPS.map((g) => (
        <div key={g.group}>
          <p className="mb-1 text-xs uppercase tracking-widest text-secondary">{g.group}</p>
          <div className="space-y-1">
            {g.items.map((it) => {
              const st = getSkincareStatus(date, it);
              return (
                <p key={it} className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{it}</span>
                  <span
                    className="font-semibold"
                    style={{ color: st === "done" ? "var(--primary)" : st === "notdone" ? "#ff4d6d" : "var(--muted-foreground)" }}
                  >
                    {st === "done" ? "Done" : st === "notdone" ? "Not Done" : "—"}
                  </span>
                </p>
              );
            })}
          </div>
        </div>
      ))}
      {reason && (
        <p className="rounded-lg border border-border p-2 text-xs text-muted-foreground">
          Missed reason: <span className="font-semibold text-foreground">{reason.reason}</span>
          {reason.note ? ` · ${reason.note}` : ""}
        </p>
      )}
    </div>
  );
}

function WorkoutDetail({ date }) {
  const day = dayName(fromKey(date));
  const sched = workoutScheduleFor(day);
  const st = workoutDayStatus(date);
  const exDay = getWorkoutExDay(date);
  const reason = getReason("workout", date);
  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs uppercase tracking-widest text-muted-foreground">{day}</p>
        <p className="font-display text-lg font-bold glow-text">{WORKOUT_DAY_TITLE[day]}</p>
        {st && (
          <span
            className="mt-1 inline-block rounded-md px-2 py-0.5 text-xs font-bold"
            style={{ background: `${WORKOUT_COLORS[st]}22`, color: WORKOUT_COLORS[st] }}
          >
            {WORKOUT_LABELS[st]}
          </span>
        )}
      </div>

      {sched === "rest" ? (
        <p className="text-sm" style={{ color: st ? WORKOUT_COLORS[st] : "var(--muted-foreground)" }}>
          {st ? WORKOUT_LABELS[st] : "Not logged"}
        </p>
      ) : (
        (sched as { group: string; items: string[] }[]).map((g) => (
          <div key={g.group}>
            <p className="mb-1 text-xs uppercase tracking-widest text-secondary">{g.group}</p>
            <div className="space-y-1">
              {g.items.map((it) => {
                const s = exDay.ex?.[g.group]?.[it];
                return (
                  <p key={it} className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{it}</span>
                    <span
                      className="font-semibold"
                      style={{ color: s === "done" ? "#4ade80" : s === "notdone" ? "#ff4d6d" : "var(--muted-foreground)" }}
                    >
                      {s === "done" ? "✓ Completed" : s === "notdone" ? "✗ Not Completed" : "—"}
                    </span>
                  </p>
                );
              })}
            </div>
          </div>
        ))
      )}

      {reason && (
        <p className="rounded-lg border border-border p-2 text-xs text-muted-foreground">
          Missed reason: <span className="font-semibold text-foreground">{reason.reason}</span>
          {reason.note ? ` · ${reason.note}` : ""}
        </p>
      )}
    </div>
  );
}

