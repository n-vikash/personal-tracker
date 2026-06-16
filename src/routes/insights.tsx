import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  BookOpen,
  Flame,
  CalendarDays,
  Dumbbell,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  Star,
} from "lucide-react";
import Layout from "../components/Layout";
import { GlassCard, SectionTitle, StatCard, ProgressRing } from "../components/ui-kit";
import { useTrackerData } from "../lib/useTrackerData";
import { monthlyInsights, monthKeys, reasonStats, MISSED_REASONS } from "../lib/tracker";

export const Route = createFileRoute("/insights")({
  head: () => ({
    meta: [
      { title: "Monthly Insights — Personal Life Tracker" },
      { name: "description", content: "Deep monthly analytics for study, workout and skincare with month-over-month comparison." },
    ],
  }),
  component: InsightsPage,
});

const fmtH = (min) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
};

function InsightsPage() {
  const [cursor, setCursor] = useState(new Date());
  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const data = useTrackerData(() => {
    const ins = monthlyInsights(year, month);
    const days = monthKeys(year, month);
    return {
      ins,
      skinReasons: reasonStats("skincare", days),
      workReasons: reasonStats("workout", days),
    };
  });

  const { study, workout, skincare, comparison } = data.ins;
  const monthLabel = cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  // combined missed reason breakdown
  const reasonCounts: Record<string, number> = {};
  for (const r of MISSED_REASONS) reasonCounts[r] = (data.skinReasons.counts[r] || 0) + (data.workReasons.counts[r] || 0);
  const reasonSorted = Object.entries(reasonCounts)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);
  const totalMissed = reasonSorted.reduce((s, [, n]) => s + n, 0);
  const topReason = reasonSorted[0]?.[0] || "—";

  return (
    <Layout>
      <SectionTitle sub="Month-by-month performance breakdown">Monthly Insights</SectionTitle>

      <GlassCard className="mb-6 flex items-center justify-between">
        <button onClick={() => setCursor(new Date(year, month - 1, 1))} className="rounded-lg border border-border p-2 text-primary">
          <ChevronLeft size={18} />
        </button>
        <h3 className="font-display text-lg font-bold glow-text">{monthLabel}</h3>
        <button onClick={() => setCursor(new Date(year, month + 1, 1))} className="rounded-lg border border-border p-2 text-primary">
          <ChevronRight size={18} />
        </button>
      </GlassCard>

      {/* Comparison */}
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <CompareCard label="Study Hours" pct={comparison.studyHours} icon={BookOpen} accent="var(--secondary)" />
        <CompareCard label="Workout Consistency" pct={comparison.workoutConsistency} icon={Dumbbell} accent="var(--primary)" />
        <CompareCard label="Skincare Consistency" pct={comparison.skincareConsistency} icon={Sparkles} accent="var(--secondary)" />
      </div>

      {/* Study */}
      <SectionTitle sub="Study analytics for the month">Study</SectionTitle>
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Clock} label="Total Study" value={`${study.totalHours}h`} accent="var(--secondary)" />
        <StatCard icon={TrendingUp} label="Avg / Day" value={fmtH(study.avgDailyMin)} />
        <StatCard icon={BookOpen} label="Top Category" value={study.topCategory} accent="var(--secondary)" />
        <StatCard icon={Star} label="Top Topic" value={study.topTopic} />
        <StatCard icon={CalendarDays} label="Active Days" value={study.activeDays} accent="var(--secondary)" />
        <StatCard icon={Flame} label="Longest Streak" value={`${study.longestStreak}d`} />
      </div>

      {/* Workout */}
      <SectionTitle sub="Workout analytics for the month">Workout</SectionTitle>
      <GlassCard className="mb-6">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
          <ProgressRing value={workout.completionRate} label="Completion" size={130} />
          <div className="grid flex-1 grid-cols-2 gap-3">
            <StatCard icon={Dumbbell} label="Workout Days" value={workout.completed} accent="var(--primary)" />
            <StatCard icon={CalendarDays} label="Rest Days" value={workout.rest} accent="#fbbf24" />
            <StatCard icon={AlertTriangle} label="Missed Days" value={workout.missed} accent="#ff4d6d" />
            <StatCard icon={Flame} label="Longest Streak" value={`${workout.longestStreak}d`} accent="var(--secondary)" />
          </div>
        </div>
      </GlassCard>

      {/* Skincare */}
      <SectionTitle sub="Skincare analytics for the month">Skincare</SectionTitle>
      <GlassCard className="mb-6">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
          <ProgressRing value={skincare.consistency} label="Consistency" size={130} color="var(--secondary)" />
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard icon={Sparkles} label="Completed Days" value={skincare.completedDays} accent="var(--primary)" />
            <StatCard icon={AlertTriangle} label="Missed Days" value={skincare.missedDays} accent="#ff4d6d" />
            <StatCard icon={Flame} label="Longest Streak" value={`${skincare.longestStreak}d`} accent="var(--secondary)" />
          </div>
        </div>
      </GlassCard>

      {/* Missed reason breakdown */}
      <SectionTitle sub="Why days were missed this month">Missed Day Reasons</SectionTitle>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-2">
        <StatCard icon={AlertTriangle} label="Most Common" value={topReason} accent="#ff4d6d" />
        <StatCard icon={CalendarDays} label="Missed Entries" value={totalMissed} accent="#ff4d6d" />
      </div>
      <GlassCard>
        <h3 className="mb-3 font-display text-sm uppercase tracking-widest text-primary">Reason Breakdown</h3>
        {reasonSorted.length === 0 ? (
          <p className="text-sm text-muted-foreground">No missed-day reasons logged this month. Great consistency!</p>
        ) : (
          <div className="space-y-3">
            {reasonSorted.map(([reason, n]) => (
              <div key={reason}>
                <div className="mb-1 flex justify-between text-sm font-semibold">
                  <span>{reason}</span>
                  <span style={{ color: "#ff4d6d" }}>{n}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[rgba(255,255,255,0.07)]">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${(n / totalMissed) * 100}%`, background: "linear-gradient(90deg,#ff4d6d,#ff8da6)" }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </Layout>
  );
}

function CompareCard({ label, pct, icon: Icon, accent }) {
  const up = pct > 0;
  const flat = pct === 0;
  const TrendIcon = flat ? Minus : up ? TrendingUp : TrendingDown;
  const color = flat ? "var(--muted-foreground)" : up ? "var(--primary)" : "#ff4d6d";
  return (
    <GlassCard className="flex items-center gap-3">
      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl" style={{ background: `${accent}22`, color: accent }}>
        <Icon size={22} />
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs uppercase tracking-widest text-muted-foreground">{label}</p>
        <p className="flex items-center gap-1 font-display text-xl font-bold" style={{ color }}>
          <TrendIcon size={18} /> {up ? "+" : ""}
          {pct}%
        </p>
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground">vs last month</p>
      </div>
    </GlassCard>
  );
}
