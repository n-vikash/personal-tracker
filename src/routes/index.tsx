import { createFileRoute } from "@tanstack/react-router";
import { Sparkles, Dumbbell, BookOpen, Flame, Trophy, ShieldCheck, ShieldAlert } from "lucide-react";
import Layout from "../components/Layout";
import QuickActions from "../components/QuickActions";
import LearningDistribution from "../components/LearningDistribution";
import { GlassCard, SectionTitle, ProgressBar, ProgressRing, StatCard } from "../components/ui-kit";
import { useTrackerData } from "../lib/useTrackerData";
import {
  todayKey,
  dayName,
  lastNDays,
  fromKey,
  skincareCompletion,
  isWorkoutDone,
  studyMinutesByDate,
  dailyProgress,
  computeStreak,
  isConfirmed,
  TRACKERS,
  skincareConsistency,
  workoutConsistency,
  monthKeys,
} from "../lib/tracker";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Personal Life Tracker" },
      { name: "description", content: "Your daily status: skincare, workout and study progress at a glance." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const data = useTrackerData(() => {
    const t = todayKey();
    const now = new Date();
    const month = monthKeys(now.getFullYear(), now.getMonth());
    return {
      skin: skincareCompletion(t),
      workout: isWorkoutDone(t) ? 100 : 0,
      study: studyMinutesByDate(t),
      overall: dailyProgress(t),
      week: lastNDays(7).map((d) => ({ key: d, value: dailyProgress(d) })),
      streak: computeStreak((d) => dailyProgress(d) >= 67),
      workoutConsistency: workoutConsistency(month),
      skincareConsistency: skincareConsistency(month),
      confirmed: {
        skincare: isConfirmed("skincare", t),
        workout: isConfirmed("workout", t),
        study: isConfirmed("study", t),
      },
    };
  });

  const now = new Date();
  const dateStr = now.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });

  return (
    <Layout>
      <div className="mb-6">
        <p className="text-xs uppercase tracking-[0.4em] text-secondary glow-text-purple">{dayName(now)}</p>
        <h1 className="font-display text-2xl font-bold glow-text md:text-3xl">{dateStr}</h1>
        <p className="text-sm text-muted-foreground">Welcome back, Hunter. Here is today's status window.</p>
      </div>

      {/* Hero */}
      <GlassCard glow className="mb-6 flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
        <div className="flex-1">
          <SectionTitle sub="Combined skincare, workout & study completion">Daily Progress</SectionTitle>
          <div className="space-y-3">
            <ProgressBar label="Study" value={data.study > 0 ? 100 : 0} color="var(--secondary)" />
            <ProgressBar label="Workout" value={data.workout} color="var(--primary)" />
            <ProgressBar label="Skincare" value={data.skin} color="var(--secondary)" />
          </div>
        </div>
        <ProgressRing value={data.overall} label="Today" />
      </GlassCard>

      {/* Stats */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Sparkles} label="Skincare" value={`${data.skin}%`} accent="var(--secondary)" />
        <StatCard icon={Dumbbell} label="Workout" value={data.workout ? "Done" : "Pending"} accent="var(--primary)" />
        <StatCard icon={BookOpen} label="Study Today" value={fmt(data.study)} accent="var(--secondary)" />
        <StatCard icon={Flame} label="Day Streak" value={data.streak} accent="var(--primary)" />
      </div>

      {/* Quick Actions */}
      <QuickActions />

      {/* Learning distribution */}
      <LearningDistribution />


      {/* Consistency (this month: completed vs missed) */}
      <GlassCard className="mb-6">
        <SectionTitle sub="This month — actual completed days vs missed days">Consistency</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-center">
            <ProgressRing value={data.workoutConsistency} label="Workout" size={130} />
          </div>
          <div className="flex items-center justify-center">
            <ProgressRing value={data.skincareConsistency} label="Skincare" size={130} color="var(--secondary)" />
          </div>
        </div>
      </GlassCard>



      {/* Daily confirmation status */}
      <GlassCard className="mb-6">
        <SectionTitle sub="Confirm each tracker on its page to lock today in">Today's Confirmation</SectionTitle>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {TRACKERS.map((t) => {
            const ok = data.confirmed[t];
            const Icon = ok ? ShieldCheck : ShieldAlert;
            return (
              <div
                key={t}
                className="flex items-center gap-3 rounded-xl border px-4 py-3"
                style={{
                  borderColor: ok ? "var(--primary)" : "var(--border)",
                  background: ok ? "rgba(79,157,255,0.12)" : "transparent",
                  boxShadow: ok ? "0 0 14px -4px var(--primary)" : "none",
                }}
              >
                <Icon size={20} style={{ color: ok ? "var(--primary)" : "var(--muted-foreground)" }} />
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-widest text-muted-foreground capitalize">{t}</p>
                  <p className="font-display text-sm font-bold" style={{ color: ok ? "var(--primary)" : "var(--muted-foreground)" }}>
                    {ok ? "Confirmed" : "Not Confirmed"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>


      {/* Weekly overview */}
      <GlassCard>
        <SectionTitle sub="Daily completion over the last 7 days">Weekly Overview</SectionTitle>
        <div className="flex items-end justify-between gap-2 sm:gap-4" style={{ height: 160 }}>
          {data.week.map((d) => {
            const date = fromKey(d.key);
            return (
              <div key={d.key} className="flex flex-1 flex-col items-center gap-2">
                <div className="relative flex w-full flex-1 items-end overflow-hidden rounded-lg bg-[rgba(255,255,255,0.05)]">
                  <div
                    className="w-full rounded-lg transition-all"
                    style={{
                      height: `${Math.max(d.value, 4)}%`,
                      background: "linear-gradient(180deg, var(--secondary), var(--primary))",
                      boxShadow: "0 0 14px -2px var(--primary)",
                    }}
                    title={`${d.value}%`}
                  />
                </div>
                <span className="text-[10px] uppercase text-muted-foreground">
                  {date.toLocaleDateString(undefined, { weekday: "short" })}
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Trophy size={16} className="text-primary" />
          Avg this week: {Math.round(data.week.reduce((s, d) => s + d.value, 0) / data.week.length)}%
        </div>
      </GlassCard>
    </Layout>
  );
}

function fmt(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}
