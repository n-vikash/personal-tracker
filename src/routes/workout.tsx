import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "framer-motion";
import { Dumbbell, Check, X, Moon, Flame, Save, Trophy, TrendingDown, Activity } from "lucide-react";
import { toast } from "sonner";
import Layout from "../components/Layout";
import { GlassCard, SectionTitle, StatCard } from "../components/ui-kit";
import { useTrackerData } from "../lib/useTrackerData";
import {
  dayName,
  todayKey,
  fromKey,
  workoutScheduleFor,
  isRestDay,
  getExerciseStatus,
  setExerciseStatus,
  getRestChoice,
  setRestChoice,
  saveWorkoutDay,
  workoutExAnalytics,
  REST_OPTIONS,
  WORKOUT_DAY_TITLE,
  monthKeys,
} from "../lib/tracker";

export const Route = createFileRoute("/workout")({
  head: () => ({
    meta: [
      { title: "Workout Tracker — Personal Life Tracker" },
      { name: "description", content: "Today's workout split with exercise-by-exercise completion tracking." },
    ],
  }),
  component: WorkoutPage,
});

const GROUP_COLORS: Record<string, string> = {
  Chest: "var(--primary)",
  Shoulders: "var(--secondary)",
  Triceps: "#4ade80",
  Back: "var(--primary)",
  Biceps: "var(--secondary)",
  Legs: "#fbbf24",
  Abs: "#ff9f4d",
  Wrist: "#7B61FF",
};

function WorkoutPage() {
  const today = dayName();
  const date = todayKey();
  const rest = isRestDay(today);

  const data = useTrackerData(() => {
    const now = new Date();
    const month = monthKeys(now.getFullYear(), now.getMonth());
    return {
      schedule: workoutScheduleFor(today),
      restChoice: getRestChoice(date),
      stats: workoutExAnalytics(month),
    };
  });

  const a = data.stats;
  const niceDate = fromKey(date).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  const handleSave = () => {
    saveWorkoutDay(date);
    toast.success("Workout Saved Successfully", { description: niceDate });
  };

  return (
    <Layout>
      <SectionTitle sub={niceDate}>Workout Tracker</SectionTitle>

      {/* Today's header */}
      <GlassCard glow className="mb-6">
        <p className="text-xs uppercase tracking-[0.3em] text-secondary glow-text-purple">Today · {today}</p>
        <h3 className="mt-1 font-display text-2xl font-bold glow-text">{WORKOUT_DAY_TITLE[today]}</h3>
      </GlassCard>

      {/* Monthly analytics */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard icon={Dumbbell} label="Workout Days" value={a.workoutDays} accent="var(--primary)" />
        <StatCard icon={Moon} label="Rest Days" value={a.restDays} accent="#4F9DFF" />
        <StatCard icon={Activity} label="Active Recovery" value={a.activeDays} accent="var(--secondary)" />
        <StatCard icon={Trophy} label="Most Completed" value={a.mostCompleted} accent="#4ade80" />
        <StatCard icon={TrendingDown} label="Most Skipped" value={a.mostSkipped} accent="#ff4d6d" />
        <StatCard icon={Flame} label="This Month" value={`${a.workoutDays}d`} accent="#fbbf24" />
      </div>

      {/* Rest day OR exercise tracking */}
      {rest ? (
        <GlassCard className="mb-24 text-center">
          <Moon size={40} className="mx-auto text-[#4F9DFF]" style={{ filter: "drop-shadow(0 0 10px #4F9DFF)" }} />
          <h3 className="mt-3 font-display text-xl font-bold glow-text">Rest Day</h3>
          <p className="mb-5 text-sm text-muted-foreground">Recover and recharge. Pick how today went.</p>
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            {REST_OPTIONS.map((o) => {
              const active = data.restChoice === o.key;
              return (
                <button
                  key={o.key}
                  onClick={() => setRestChoice(date, o.key)}
                  className="rounded-xl px-5 py-3 font-display text-sm font-bold uppercase tracking-wider transition"
                  style={{
                    border: `1px solid ${active ? "#4F9DFF" : "var(--border)"}`,
                    background: active ? "#4F9DFF" : "transparent",
                    color: active ? "#050505" : "#4F9DFF",
                    boxShadow: active ? "0 0 16px -2px #4F9DFF" : "none",
                  }}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        </GlassCard>
      ) : (
        <div className="mb-24 space-y-4">
          {(data.schedule as { group: string; items: string[] }[]).map((g) => {
            const color = GROUP_COLORS[g.group] || "var(--primary)";
            return (
              <GlassCard key={g.group}>
                <h3 className="mb-3 font-display text-sm uppercase tracking-widest" style={{ color }}>
                  {g.group}
                </h3>
                <div className="space-y-2">
                  {g.items.map((item) => {
                    const status = getExerciseStatus(date, g.group, item);
                    return (
                      <div
                        key={item}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border p-3"
                      >
                        <span className="min-w-0 truncate text-sm font-semibold">{item}</span>
                        <div className="flex shrink-0 gap-2">
                          <ExBtn
                            active={status === "done"}
                            color="#4ade80"
                            icon={Check}
                            onClick={() => setExerciseStatus(date, g.group, item, "done")}
                          />
                          <ExBtn
                            active={status === "notdone"}
                            color="#ff4d6d"
                            icon={X}
                            onClick={() => setExerciseStatus(date, g.group, item, "notdone")}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Sticky save button */}
      <div className="fixed inset-x-0 bottom-16 z-30 px-4 md:bottom-4">
        <div className="mx-auto max-w-2xl">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleSave}
            className="flex w-full items-center justify-center gap-2 rounded-2xl py-4 font-display text-base font-bold uppercase tracking-widest text-[#050505]"
            style={{
              background: "linear-gradient(90deg, var(--secondary), var(--primary))",
              boxShadow: "0 0 28px -4px var(--primary)",
            }}
          >
            <Save size={20} /> Save Today's Workout
          </motion.button>
        </div>
      </div>
    </Layout>
  );
}

function ExBtn({ active, color, icon: Icon, onClick }) {
  return (
    <button
      onClick={onClick}
      className="grid h-9 w-9 place-items-center rounded-lg transition"
      style={{
        border: `1px solid ${active ? color : "var(--border)"}`,
        background: active ? color : "transparent",
        color: active ? "#050505" : color,
        boxShadow: active ? `0 0 14px -2px ${color}` : "none",
      }}
    >
      <Icon size={18} />
    </button>
  );
}
