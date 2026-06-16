import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { BookOpen, Plus, Trash2, Clock, TrendingUp, Layers, Star, Zap } from "lucide-react";
import Layout from "../components/Layout";
import ConfirmDay from "../components/ConfirmDay";
import { GlassCard, SectionTitle, StatCard } from "../components/ui-kit";
import { useTrackerData } from "../lib/useTrackerData";
import {
  todayKey,
  fromKey,
  getStudy,
  addStudy,
  deleteStudy,
  lastNDays,
  STUDY_CATEGORIES,
  studyByCategory,
  studyCategoryColor,
  mostStudiedCategory,
  mostStudiedTopic,
} from "../lib/tracker";

export const Route = createFileRoute("/study")({
  head: () => ({
    meta: [
      { title: "Study Tracker — Personal Life Tracker" },
      { name: "description", content: "Goal-based learning tracker with categories, topics, durations and category analytics." },
    ],
  }),
  component: StudyPage,
});

const emptyForm = () => ({ date: todayKey(), category: "Full Stack Development", topic: "", amount: "", unit: "min", notes: "" });

function StudyPage() {
  const [form, setForm] = useState(emptyForm());
  const logs = useTrackerData(() => getStudy());

  const submit = (e) => {
    e.preventDefault();
    if (!form.topic || !form.amount) return;
    const minutes = form.unit === "hr" ? Math.round(Number(form.amount) * 60) : Number(form.amount);
    if (!minutes) return;
    addStudy({ date: form.date, category: form.category, topic: form.topic, minutes, notes: form.notes });
    setForm({ ...emptyForm(), category: form.category, date: form.date });
  };

  const quickPick = (cat) => {
    setForm((f) => ({ ...f, category: cat }));
    if (typeof document !== "undefined") document.getElementById("study-topic")?.focus();
  };

  const week = lastNDays(7);
  const month = lastNDays(30);
  const sum = (arr) => logs.filter((l) => arr.includes(l.date)).reduce((s, l) => s + Number(l.minutes), 0);
  const total = logs.reduce((s, l) => s + Number(l.minutes), 0);

  const catTotals = studyByCategory(null) as Record<string, number>;
  const grandTotal = Object.values(catTotals).reduce((s, n) => s + n, 0) || 1;
  const cats = STUDY_CATEGORIES.map((c) => ({ ...c, mins: catTotals[c.key] || 0 })).sort((a, b) => b.mins - a.mins);

  const topicCat = STUDY_CATEGORIES.find((c) => c.key === form.category);
  const sorted = [...logs].sort((a, b) => (a.date < b.date ? 1 : -1));

  return (
    <Layout>
      <SectionTitle sub="Track learning by category, topic and time">Study Tracker</SectionTitle>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Clock} label="Total Hours" value={fmt(total)} />
        <StatCard icon={TrendingUp} label="This Week" value={fmt(sum(week))} accent="var(--secondary)" />
        <StatCard icon={Star} label="Top Category" value={mostStudiedCategory(month)} />
        <StatCard icon={Layers} label="Top Topic" value={mostStudiedTopic(month)} accent="var(--secondary)" />
      </div>

      {/* Quick add category buttons */}
      <GlassCard className="mb-6">
        <p className="mb-2 flex items-center gap-1.5 text-xs uppercase tracking-widest text-primary">
          <Zap size={13} /> Quick Add Category
        </p>
        <div className="flex flex-wrap gap-2">
          {STUDY_CATEGORIES.map((c) => {
            const active = form.category === c.key;
            return (
              <button
                key={c.key}
                onClick={() => quickPick(c.key)}
                className="rounded-xl border px-3 py-2 text-xs font-bold uppercase tracking-wider transition"
                style={{
                  borderColor: active ? c.color : "var(--border)",
                  background: active ? c.color : "transparent",
                  color: active ? "#050505" : c.color,
                  boxShadow: active ? `0 0 14px -2px ${c.color}` : "none",
                }}
              >
                {c.short}
              </button>
            );
          })}
        </div>
      </GlassCard>

      <div className="grid gap-4 md:grid-cols-2">
        <GlassCard glow>
          <h3 className="mb-3 font-display text-sm uppercase tracking-widest text-primary">Add Session</h3>
          <form onSubmit={submit} className="space-y-3">
            <Field label="Date">
              <input type="date" max={todayKey()} value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Category">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls}>
                {STUDY_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>{c.key}</option>
                ))}
              </select>
            </Field>
            <Field label="Topic Name">
              <input id="study-topic" value={form.topic} list="topic-suggestions" placeholder="e.g. React Hooks"
                onChange={(e) => setForm({ ...form, topic: e.target.value })} className={inputCls} />
              <datalist id="topic-suggestions">
                {(topicCat?.topics || []).map((t) => <option key={t} value={t} />)}
              </datalist>
            </Field>
            <Field label="Duration">
              <div className="flex gap-2">
                <input type="number" min="1" step={form.unit === "hr" ? "0.5" : "1"} value={form.amount} placeholder={form.unit === "hr" ? "2" : "60"}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })} className={inputCls} />
                <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className={`${inputCls} w-28`}>
                  <option value="min">Minutes</option>
                  <option value="hr">Hours</option>
                </select>
              </div>
            </Field>
            <Field label="Notes">
              <textarea value={form.notes} rows={3} placeholder="What did you cover?"
                onChange={(e) => setForm({ ...form, notes: e.target.value })} className={inputCls} />
            </Field>
            <button type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl py-3 font-display text-sm font-bold uppercase tracking-wider transition"
              style={{ background: "var(--primary)", color: "#050505", boxShadow: "0 0 18px var(--primary)" }}>
              <Plus size={18} /> Log Session
            </button>
          </form>
        </GlassCard>

        <GlassCard>
          <h3 className="mb-3 font-display text-sm uppercase tracking-widest text-primary">Learning Distribution</h3>
          {grandTotal <= 1 ? (
            <p className="text-sm text-muted-foreground">No sessions yet.</p>
          ) : (
            <div className="space-y-3">
              {cats.map((c) => (
                <div key={c.key}>
                  <div className="mb-1 flex justify-between text-sm font-semibold">
                    <span style={{ color: c.color }}>{c.key}</span>
                    <span className="text-muted-foreground">{fmt(c.mins)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[rgba(255,255,255,0.07)]">
                    <div className="h-full rounded-full"
                      style={{ width: `${(c.mins / grandTotal) * 100}%`, background: c.color, boxShadow: `0 0 8px ${c.color}` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      <GlassCard className="mt-6">
        <h3 className="mb-3 font-display text-sm uppercase tracking-widest text-primary">Daily Logs</h3>
        {sorted.length === 0 ? (
          <p className="text-sm text-muted-foreground">No sessions logged yet.</p>
        ) : (
          <div className="space-y-2">
            {sorted.map((l) => {
              const color = studyCategoryColor(l.category);
              return (
                <div key={l.id} className="flex items-start justify-between gap-3 rounded-xl border border-border p-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{l.topic}</span>
                      <span className="rounded-md px-2 py-0.5 text-xs font-bold" style={{ background: `${color}22`, color }}>
                        {fmt(Number(l.minutes))}
                      </span>
                    </div>
                    <p className="text-xs font-semibold" style={{ color }}>{l.category}</p>
                    <p className="text-xs text-muted-foreground">
                      {fromKey(l.date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                    </p>
                    {l.notes && <p className="mt-1 text-sm text-muted-foreground">{l.notes}</p>}
                  </div>
                  <button onClick={() => deleteStudy(l.id)} className="shrink-0 text-muted-foreground hover:text-destructive">
                    <Trash2 size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </GlassCard>
      <ConfirmDay tracker="study" />
    </Layout>
  );
}

const inputCls = "w-full rounded-lg border border-border bg-[var(--input)] px-3 py-2 text-sm text-foreground outline-none focus:border-[var(--primary)]";

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs uppercase tracking-widest text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function fmt(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}
