import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Dumbbell, BookOpen, Check, X, Moon, Plus, Zap } from "lucide-react";
import { toast } from "sonner";
import { GlassCard, SectionTitle } from "./ui-kit";
import { useTrackerData } from "../lib/useTrackerData";
import {
  SKINCARE_GROUPS,
  todayKey,
  getSkincareStatus,
  setSkincareStatus,
  getWorkoutStatus,
  setWorkoutStatus,
  addStudy,
  STUDY_CATEGORIES,
} from "../lib/tracker";

const WORKOUT_OPTS = [
  { key: "completed", label: "Completed", color: "var(--primary)", icon: Check },
  { key: "rest", label: "Rest", color: "#fbbf24", icon: Moon },
  { key: "missed", label: "Missed", color: "#ff4d6d", icon: X },
];

export default function QuickActions() {
  const t = todayKey();
  const state = useTrackerData(() => ({ workout: getWorkoutStatus(t) }));
  const [form, setForm] = useState({ category: "Full Stack Development", topic: "", minutes: "", notes: "" });

  const logStudy = (e) => {
    e.preventDefault();
    if (!form.topic || !form.minutes) return;
    addStudy({ date: t, category: form.category, topic: form.topic, minutes: Number(form.minutes), notes: form.notes });
    setForm({ category: form.category, topic: "", minutes: "", notes: "" });
    toast.success("Study session logged.");
  };

  return (
    <GlassCard className="mb-6">
      <SectionTitle sub="Log everything for today without leaving the dashboard">
        <span className="flex items-center gap-2">
          <Zap size={16} className="text-primary" /> Quick Actions
        </span>
      </SectionTitle>

      {/* Skincare */}
      <div className="mb-5">
        <p className="mb-2 flex items-center gap-1.5 text-xs uppercase tracking-widest text-secondary">
          <Sparkles size={13} /> Skincare
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {SKINCARE_GROUPS.flatMap((g) => g.items).map((item) => {
            const status = getSkincareStatus(t, item);
            return (
              <div
                key={item}
                className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2"
                style={{
                  background:
                    status === "done"
                      ? "rgba(79,157,255,0.12)"
                      : status === "notdone"
                      ? "rgba(255,77,109,0.10)"
                      : "transparent",
                }}
              >
                <span className={`truncate text-sm font-semibold ${status ? "" : "text-muted-foreground"}`}>{item}</span>
                <div className="flex shrink-0 gap-1.5">
                  <MiniBtn active={status === "done"} color="var(--primary)" onClick={() => setSkincareStatus(t, item, "done")}>
                    <Check size={14} strokeWidth={3} />
                  </MiniBtn>
                  <MiniBtn active={status === "notdone"} color="#ff4d6d" onClick={() => setSkincareStatus(t, item, "notdone")}>
                    <X size={14} strokeWidth={3} />
                  </MiniBtn>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Workout */}
      <div className="mb-5">
        <p className="mb-2 flex items-center gap-1.5 text-xs uppercase tracking-widest text-primary">
          <Dumbbell size={13} /> Workout
        </p>
        <div className="flex flex-wrap gap-2">
          {WORKOUT_OPTS.map((o) => {
            const Icon = o.icon;
            const active = state.workout === o.key;
            return (
              <motion.button
                key={o.key}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setWorkoutStatus(t, o.key);
                  toast.success(`Workout: ${o.label}`);
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold uppercase tracking-wider transition"
                style={{
                  border: `1px solid ${active ? o.color : "var(--border)"}`,
                  background: active ? o.color : "transparent",
                  color: active ? "#050505" : o.color,
                  boxShadow: active ? `0 0 14px -2px ${o.color}` : "none",
                }}
              >
                <Icon size={15} /> {o.label}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Study */}
      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs uppercase tracking-widest text-secondary">
          <BookOpen size={13} /> Study Quick Entry
        </p>
        <div className="mb-2 flex flex-wrap gap-1.5">
          {STUDY_CATEGORIES.map((c) => {
            const active = form.category === c.key;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => setForm({ ...form, category: c.key })}
                className="rounded-lg border px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wide transition"
                style={{
                  borderColor: active ? c.color : "var(--border)",
                  background: active ? c.color : "transparent",
                  color: active ? "#050505" : c.color,
                }}
              >
                {c.short}
              </button>
            );
          })}
        </div>
        <form onSubmit={logStudy} className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <input
            value={form.topic}
            placeholder="Topic (e.g. React Hooks)"
            onChange={(e) => setForm({ ...form, topic: e.target.value })}
            className={inputCls}
          />
          <input
            type="number"
            min="1"
            value={form.minutes}
            placeholder="Mins"
            onChange={(e) => setForm({ ...form, minutes: e.target.value })}
            className={`${inputCls} sm:w-24`}
          />
          <motion.button
            whileTap={{ scale: 0.95 }}
            type="submit"
            className="flex items-center justify-center gap-1 rounded-lg px-4 py-2 text-sm font-bold uppercase tracking-wider"
            style={{ background: "var(--primary)", color: "#050505", boxShadow: "0 0 14px var(--primary)" }}
          >
            <Plus size={16} /> Log
          </motion.button>
          <input
            value={form.notes}
            placeholder="Notes (optional)"
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className={`${inputCls} sm:col-span-3`}
          />
        </form>
      </div>
    </GlassCard>
  );
}

const inputCls =
  "w-full rounded-lg border border-border bg-[var(--input)] px-3 py-2 text-sm text-foreground outline-none focus:border-[var(--primary)]";

function MiniBtn({ active, color, onClick, children }) {
  return (
    <motion.button
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      className="grid h-8 w-8 place-items-center rounded-lg border transition"
      style={{
        borderColor: active ? color : "var(--border)",
        background: active ? color : "transparent",
        color: active ? "#050505" : "var(--muted-foreground)",
        boxShadow: active ? `0 0 10px -2px ${color}` : "none",
      }}
    >
      {children}
    </motion.button>
  );
}
