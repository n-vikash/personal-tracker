import { motion } from "framer-motion";

export function GlassCard({ children, className = "", glow = false, ...props }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className={`glass rounded-2xl p-5 ${glow ? "neon-border" : ""} ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function SectionTitle({ children, sub }) {
  return (
    <div className="mb-4">
      <h2 className="font-display text-lg font-bold uppercase tracking-wider glow-text">{children}</h2>
      {sub && <p className="text-sm text-muted-foreground">{sub}</p>}
    </div>
  );
}

export function ProgressBar({ value, color = "var(--primary)", label }) {
  return (
    <div>
      {label && (
        <div className="mb-1 flex items-center justify-between text-sm font-semibold">
          <span className="text-muted-foreground">{label}</span>
          <span style={{ color }}>{value}%</span>
        </div>
      )}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[rgba(255,255,255,0.07)]">
        <motion.div
          className="relative h-full rounded-full bar-shimmer"
          style={{
            background: `linear-gradient(90deg, ${color}, var(--secondary))`,
            boxShadow: `0 0 12px ${color}`,
          }}
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}

export function ProgressRing({ value, size = 140, stroke = 10, label, color = "var(--primary)" }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (value / 100) * c;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: "easeOut" }}
          style={{ filter: `drop-shadow(0 0 6px ${color})` }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="font-display text-3xl font-bold glow-text">{value}%</span>
        {label && <span className="text-xs uppercase tracking-widest text-muted-foreground">{label}</span>}
      </div>
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, accent = "var(--primary)" }) {
  return (
    <GlassCard className="flex items-center gap-4">
      <div
        className="grid h-12 w-12 shrink-0 place-items-center rounded-xl"
        style={{ background: `${accent}22`, color: accent, boxShadow: `0 0 16px -4px ${accent}` }}
      >
        {Icon && <Icon size={22} />}
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs uppercase tracking-widest text-muted-foreground">{label}</p>
        <p className="font-display text-2xl font-bold">{value}</p>
      </div>
    </GlassCard>
  );
}
