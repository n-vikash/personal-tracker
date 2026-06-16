import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Upload, Database, FileJson, FileSpreadsheet, History, AlertTriangle, Check, X } from "lucide-react";
import { toast } from "sonner";
import Layout from "../components/Layout";
import { GlassCard, SectionTitle, StatCard } from "../components/ui-kit";
import { useTrackerData } from "../lib/useTrackerData";
import { exportData, exportCSV, importData, validateBackup, countRecords, getBackupHistory, addBackupHistory, lastBackup } from "../lib/tracker";

export const Route = createFileRoute("/backup")({
  head: () => ({
    meta: [
      { title: "Backup & Restore — Personal Life Tracker" },
      { name: "description", content: "Export your tracker data to JSON or CSV and restore from a backup file." },
    ],
  }),
  component: BackupPage,
});

function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function BackupPage() {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [pending, setPending] = useState<any>(null);
  const state = useTrackerData(() => ({ history: getBackupHistory(), last: lastBackup(), records: countRecords() }));

  const stamp = () => new Date().toISOString().slice(0, 10);

  const exportJSON = () => {
    download(`life-tracker-${stamp()}.json`, JSON.stringify(exportData(), null, 2), "application/json");
    addBackupHistory("export");
    toast.success("JSON backup downloaded.");
  };
  const exportCsv = () => {
    download(`life-tracker-${stamp()}.csv`, exportCSV(), "text/csv");
    addBackupHistory("export-csv");
    toast.success("CSV export downloaded.");
  };

  const onFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const obj = JSON.parse(String(reader.result));
        if (!validateBackup(obj)) {
          toast.error("Invalid backup file.");
          return;
        }
        setPending(obj);
      } catch {
        toast.error("Could not read file — not valid JSON.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const confirmRestore = () => {
    try {
      importData(pending);
      toast.success("Data restored successfully.");
    } catch (err) {
      toast.error((err as Error)?.message || "Restore failed.");
    }
    setPending(null);
  };

  return (
    <Layout>
      <SectionTitle sub="Export, import and validate your tracker data">Backup & Restore</SectionTitle>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard icon={Database} label="Total Records" value={state.records} />
        <StatCard
          icon={History}
          label="Last Backup"
          value={state.last ? new Date(state.last.at).toLocaleDateString() : "Never"}
          accent="var(--secondary)"
        />
        <StatCard icon={FileJson} label="Backups Made" value={state.history.length} />
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <GlassCard glow>
          <h3 className="mb-2 flex items-center gap-2 font-display text-sm uppercase tracking-widest text-primary">
            <Download size={16} /> Export
          </h3>
          <p className="mb-4 text-sm text-muted-foreground">
            Includes study, workout, skincare, calendar, confirmations, reasons & settings.
          </p>
          <div className="flex flex-col gap-3">
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={exportJSON}
              className="flex items-center justify-center gap-2 rounded-xl py-3 font-display text-sm font-bold uppercase tracking-wider"
              style={{ background: "var(--primary)", color: "#050505", boxShadow: "0 0 18px var(--primary)" }}
            >
              <FileJson size={18} /> Export JSON
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={exportCsv}
              className="flex items-center justify-center gap-2 rounded-xl border border-border py-3 font-display text-sm font-bold uppercase tracking-wider text-secondary"
            >
              <FileSpreadsheet size={18} /> Export CSV
            </motion.button>
          </div>
        </GlassCard>

        <GlassCard>
          <h3 className="mb-2 flex items-center gap-2 font-display text-sm uppercase tracking-widest text-primary">
            <Upload size={16} /> Restore
          </h3>
          <p className="mb-4 text-sm text-muted-foreground">
            Import a JSON backup. The file is validated before anything is overwritten.
          </p>
          <input ref={fileRef} type="file" accept="application/json,.json" onChange={onFile} className="hidden" />
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-xl py-3 font-display text-sm font-bold uppercase tracking-wider"
            style={{ background: "linear-gradient(90deg, var(--secondary), var(--primary))", color: "#050505", boxShadow: "0 0 18px -2px var(--secondary)" }}
          >
            <Upload size={18} /> Import Backup
          </motion.button>
        </GlassCard>
      </div>

      <GlassCard>
        <h3 className="mb-3 flex items-center gap-2 font-display text-sm uppercase tracking-widest text-primary">
          <History size={16} /> Backup History
        </h3>
        {state.history.length === 0 ? (
          <p className="text-sm text-muted-foreground">No backups yet.</p>
        ) : (
          <div className="space-y-2">
            {state.history.map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3">
                <div>
                  <p className="font-semibold capitalize">{b.type.replace("-", " ")}</p>
                  <p className="text-xs text-muted-foreground">{new Date(b.at).toLocaleString()}</p>
                </div>
                <span className="rounded-md bg-[rgba(79,157,255,0.15)] px-2 py-0.5 text-xs font-bold text-primary">
                  {b.records} records
                </span>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      <AnimatePresence>
        {pending && (
          <motion.div
            className="fixed inset-0 z-50 grid place-items-center p-4"
            style={{ background: "rgba(3,5,12,0.7)", backdropFilter: "blur(4px)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPending(null)}
          >
            <motion.div
              className="glass neon-border w-full max-w-sm rounded-2xl p-6 text-center"
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full neon-border" style={{ color: "#ff4d6d" }}>
                <AlertTriangle size={28} />
              </span>
              <h3 className="font-display text-lg font-bold uppercase tracking-wider glow-text">Restore Data?</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                This will overwrite your current data with the backup ({pending.data?.study?.length ?? 0} study sessions). This cannot be undone.
              </p>
              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setPending(null)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border py-3 text-sm font-bold uppercase tracking-wider text-muted-foreground"
                >
                  <X size={16} /> Cancel
                </button>
                <button
                  onClick={confirmRestore}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold uppercase tracking-wider"
                  style={{ background: "#ff4d6d", color: "#050505", boxShadow: "0 0 18px -2px #ff4d6d" }}
                >
                  <Check size={16} /> Restore
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
}
