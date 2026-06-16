import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Doughnut } from "react-chartjs-2";
import { GraduationCap } from "lucide-react";
import { GlassCard, SectionTitle } from "./ui-kit";
import { useTrackerData } from "../lib/useTrackerData";
import { STUDY_CATEGORIES, studyByCategory, monthKeys, mostStudiedCategory } from "../lib/tracker";

ChartJS.register(ArcElement, Tooltip, Legend);

export default function LearningDistribution() {
  const d = useTrackerData(() => {
    const now = new Date();
    const month = monthKeys(now.getFullYear(), now.getMonth());
    const all = studyByCategory(null);
    const monthly = studyByCategory(month);
    return { all, monthly, topCat: mostStudiedCategory(null) };
  });

  const cats = STUDY_CATEGORIES.map((c) => ({ ...c, mins: d.all[c.key] || 0, monthMins: d.monthly[c.key] || 0 }));
  const total = cats.reduce((s, c) => s + c.mins, 0);

  return (
    <GlassCard className="mb-6">
      <SectionTitle sub="Hours studied per learning category">
        <span className="flex items-center gap-2">
          <GraduationCap size={16} className="text-primary" /> Learning Distribution
        </span>
      </SectionTitle>

      {total === 0 ? (
        <p className="text-sm text-muted-foreground">No study sessions yet. Log one to see your distribution.</p>
      ) : (
        <div className="grid items-center gap-6 sm:grid-cols-2">
          <div className="mx-auto" style={{ maxWidth: 240, height: 240 }}>
            <Doughnut
              data={{
                labels: cats.filter((c) => c.mins > 0).map((c) => c.key),
                datasets: [
                  {
                    data: cats.filter((c) => c.mins > 0).map((c) => Math.round((c.mins / 60) * 10) / 10),
                    backgroundColor: cats.filter((c) => c.mins > 0).map((c) => c.color),
                    borderColor: "rgba(5,5,5,0.6)",
                    borderWidth: 2,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                cutout: "62%",
                plugins: {
                  legend: { display: false },
                  tooltip: { callbacks: { label: (c) => `${c.label}: ${c.parsed}h` } },
                },
              }}
            />
          </div>

          <div className="space-y-2.5">
            {cats.map((c) => (
              <div key={c.key} className="flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2 font-semibold">
                  <span className="h-3 w-3 rounded-full" style={{ background: c.color, boxShadow: `0 0 6px ${c.color}` }} />
                  {c.short}
                </span>
                <span className="text-muted-foreground">
                  <span style={{ color: c.color }}>{Math.round((c.mins / 60) * 10) / 10}h</span>
                  <span className="ml-2 text-xs">({Math.round((c.monthMins / 60) * 10) / 10}h this mo.)</span>
                </span>
              </div>
            ))}
            <p className="pt-1 text-xs uppercase tracking-widest text-muted-foreground">
              Most studied: <span className="font-bold text-primary">{d.topCat}</span>
            </p>
          </div>
        </div>
      )}
    </GlassCard>
  );
}
