import { createFileRoute } from "@tanstack/react-router";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line, Bar } from "react-chartjs-2";
import Layout from "../components/Layout";
import { GlassCard, SectionTitle } from "../components/ui-kit";
import { useTrackerData } from "../lib/useTrackerData";
import {
  lastNDays,
  fromKey,
  studyMinutesByDate,
  getWorkoutStatus,
  skincareCompletion,
  getStudy,
} from "../lib/tracker";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler);

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics — Personal Life Tracker" },
      { name: "description", content: "Charts for study hours, workout consistency and skincare consistency." },
    ],
  }),
  component: AnalyticsPage,
});

const GRID = { color: "rgba(255,255,255,0.06)" };
const TICK = { color: "rgba(255,255,255,0.55)", font: { family: "Rajdhani" } };

function AnalyticsPage() {
  const d = useTrackerData(() => {
    getStudy();
    const days = lastNDays(14);
    const labels = days.map((k) => fromKey(k).toLocaleDateString(undefined, { month: "short", day: "numeric" }));
    const WMAP = { completed: 3, rest: 2, missed: 1 };
    const WCOLOR = { completed: "rgba(79,157,255,0.8)", rest: "rgba(251,191,36,0.8)", missed: "rgba(255,77,109,0.8)" };
    return {
      labels,
      study: days.map((k) => Math.round((studyMinutesByDate(k) / 60) * 10) / 10),
      workout: days.map((k) => WMAP[getWorkoutStatus(k)] || 0),
      workoutColors: days.map((k) => WCOLOR[getWorkoutStatus(k)] || "rgba(255,255,255,0.12)"),
      skincare: days.map((k) => skincareCompletion(k)),
    };
  });

  const baseOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: "#fff", font: { family: "Rajdhani" } } } },
    scales: { x: { grid: GRID, ticks: TICK }, y: { grid: GRID, ticks: TICK, beginAtZero: true } },
  };

  return (
    <Layout>
      <SectionTitle sub="Your performance trends over the last 14 days">Analytics</SectionTitle>

      <div className="space-y-6">
        <GlassCard glow>
          <h3 className="mb-3 font-display text-sm uppercase tracking-widest text-primary">Study Hours</h3>
          <div style={{ height: 260 }}>
            <Line
              options={baseOptions}
              data={{
                labels: d.labels,
                datasets: [
                  {
                    label: "Hours",
                    data: d.study,
                    borderColor: "#4F9DFF",
                    backgroundColor: "rgba(79,157,255,0.18)",
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: "#7B61FF",
                  },
                ],
              }}
            />
          </div>
        </GlassCard>

        <GlassCard>
          <h3 className="mb-3 font-display text-sm uppercase tracking-widest text-primary">Workout Status</h3>
          <div style={{ height: 260 }}>
            <Bar
              options={{
                ...baseOptions,
                plugins: { legend: { display: false } },
                scales: {
                  ...baseOptions.scales,
                  y: {
                    ...baseOptions.scales.y,
                    max: 3,
                    ticks: {
                      ...TICK,
                      stepSize: 1,
                      callback: (v) => ({ 3: "Completed", 2: "Rest", 1: "Missed", 0: "—" }[v] ?? ""),
                    },
                  },
                },
              }}
              data={{
                labels: d.labels,
                datasets: [
                  {
                    label: "Status",
                    data: d.workout,
                    backgroundColor: d.workoutColors,
                    borderWidth: 0,
                    borderRadius: 6,
                  },
                ],
              }}
            />
          </div>
        </GlassCard>


        <GlassCard>
          <h3 className="mb-3 font-display text-sm uppercase tracking-widest text-primary">Skincare Consistency</h3>
          <div style={{ height: 260 }}>
            <Bar
              options={{ ...baseOptions, scales: { ...baseOptions.scales, y: { ...baseOptions.scales.y, max: 100 } } }}
              data={{
                labels: d.labels,
                datasets: [
                  {
                    label: "% Complete",
                    data: d.skincare,
                    backgroundColor: "rgba(79,157,255,0.7)",
                    borderColor: "#4F9DFF",
                    borderWidth: 1,
                    borderRadius: 6,
                  },
                ],
              }}
            />
          </div>
        </GlassCard>
      </div>
    </Layout>
  );
}
