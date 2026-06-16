import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ShieldCheck, Check, X, Clock } from "lucide-react";
import { toast } from "sonner";
import { useTrackerData } from "../lib/useTrackerData";
import { todayKey, fromKey, isConfirmed, getConfirmation, confirmDay } from "../lib/tracker";

const LABELS = {
  skincare: "Skincare",
  workout: "Workout",
  study: "Study",
};

export default function ConfirmDay({ tracker }) {
  const [open, setOpen] = useState(false);
  const [burst, setBurst] = useState(false);

  const state = useTrackerData(() => ({
    confirmed: isConfirmed(tracker),
    record: getConfirmation(tracker),
  }));

  const handleConfirm = () => {
    const ok = confirmDay(tracker);
    setOpen(false);
    if (!ok) {
      toast.error("Today's progress has already been confirmed.");
      return;
    }
    setBurst(true);
    setTimeout(() => setBurst(false), 1400);
    toast.success("Today's progress saved successfully.");
  };

  const ts = state.record?.confirmed_at
    ? new Date(state.record.confirmed_at).toLocaleString(undefined, {
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <>
      {/* Sticky confirmation bar */}
      <div className="sticky bottom-16 z-20 mt-8 md:bottom-4">
        {state.confirmed ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass neon-border flex items-center justify-center gap-3 rounded-2xl px-5 py-4"
          >
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--primary)] text-[#050505] shadow-[0_0_18px_var(--primary)]">
              <ShieldCheck size={20} />
            </span>
            <div className="text-center">
              <p className="font-display text-sm font-bold uppercase tracking-wider glow-text">Day Confirmed</p>
              {ts && (
                <p className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                  <Clock size={12} /> {ts}
                </p>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => setOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl py-4 font-display text-base font-bold uppercase tracking-[0.2em] transition animate-pulse-glow"
            style={{
              background: "linear-gradient(90deg, var(--secondary), var(--primary))",
              color: "#050505",
              boxShadow: "0 0 24px -2px var(--primary)",
            }}
          >
            <ShieldCheck size={22} /> Confirm Day
          </motion.button>
        )}
      </div>

      {/* Confirmation modal */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 grid place-items-center p-4"
            style={{ background: "rgba(3,5,12,0.7)", backdropFilter: "blur(4px)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          >
            <motion.div
              className="glass neon-border w-full max-w-sm rounded-2xl p-6 text-center"
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full neon-border text-primary">
                <ShieldCheck size={28} />
              </span>
              <h3 className="font-display text-lg font-bold uppercase tracking-wider glow-text">
                Confirm {LABELS[tracker]}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Are you sure you want to save today's progress? You can still edit it later.
              </p>
              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setOpen(false)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border py-3 text-sm font-bold uppercase tracking-wider text-muted-foreground transition"
                >
                  <X size={16} /> Cancel
                </button>
                <button
                  onClick={handleConfirm}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold uppercase tracking-wider transition"
                  style={{ background: "var(--primary)", color: "#050505", boxShadow: "0 0 18px var(--primary)" }}
                >
                  <Check size={16} /> Confirm
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success animation */}
      <AnimatePresence>
        {burst && (
          <motion.div
            className="pointer-events-none fixed inset-0 z-[60] grid place-items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.span
              className="grid h-28 w-28 place-items-center rounded-full"
              style={{ background: "var(--primary)", color: "#050505", boxShadow: "0 0 60px var(--primary)" }}
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: [0, 1.2, 1], rotate: 0 }}
              transition={{ duration: 0.6 }}
            >
              <Check size={56} strokeWidth={3} />
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
