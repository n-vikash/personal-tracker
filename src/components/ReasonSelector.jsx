import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HelpCircle } from "lucide-react";
import { useTrackerData } from "../lib/useTrackerData";
import { MISSED_REASONS, getReason, setReason } from "../lib/tracker";

// Optional reason selector shown when a tracker day is marked missed / not done.
export default function ReasonSelector({ tracker, date, label = "Why was it missed?" }) {
  const record = useTrackerData(() => getReason(tracker, date));
  const [note, setNote] = useState(record?.note || "");

  const pick = (reason) => {
    if (record?.reason === reason) setReason(tracker, null, "", date);
    else setReason(tracker, reason, note, date);
  };

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className="mt-3 overflow-hidden rounded-xl border border-border p-3"
      style={{ background: "rgba(255,77,109,0.06)" }}
    >
      <p className="mb-2 flex items-center gap-1.5 text-xs uppercase tracking-widest text-muted-foreground">
        <HelpCircle size={13} /> {label} <span className="opacity-60">(optional)</span>
      </p>
      <div className="flex flex-wrap gap-2">
        {MISSED_REASONS.map((r) => {
          const active = record?.reason === r;
          return (
            <button
              key={r}
              onClick={() => pick(r)}
              className="rounded-full border px-3 py-1.5 text-xs font-semibold transition"
              style={{
                borderColor: active ? "#ff4d6d" : "var(--border)",
                background: active ? "#ff4d6d" : "transparent",
                color: active ? "#050505" : "var(--muted-foreground)",
                boxShadow: active ? "0 0 12px -2px #ff4d6d" : "none",
              }}
            >
              {r}
            </button>
          );
        })}
      </div>
      <AnimatePresence>
        {record && (
          <motion.input
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            value={note}
            placeholder="Add a custom note..."
            onChange={(e) => setNote(e.target.value)}
            onBlur={() => setReason(tracker, record.reason, note, date)}
            className="mt-3 w-full rounded-lg border border-border bg-[var(--input)] px-3 py-2 text-sm text-foreground outline-none focus:border-[var(--primary)]"
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
