import { motion, useReducedMotion } from "motion/react";
import { percent } from "../lib/format";

/** A half-circle risk gauge. `value` is 0-1 and the arc draws itself to that point. */
export default function Gauge({ value, color, label, size = 220 }: { value: number; color: string; label: string; size?: number }) {
  const reduce = useReducedMotion();
  const v = Math.min(1, Math.max(0, value));
  return (
    <div className="relative" style={{ width: size, height: size * 0.62 }} role="img" aria-label={`Risk score ${percent(v, 0)}, ${label}`}>
      <svg viewBox="0 0 200 124" width="100%" height="100%" aria-hidden="true">
        <path d="M20 104 A80 80 0 0 1 180 104" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="14" strokeLinecap="round" />
        <motion.path
          d="M20 104 A80 80 0 0 1 180 104"
          fill="none"
          stroke={color}
          strokeWidth="14"
          strokeLinecap="round"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: Math.max(v, 0.012), stroke: color }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          style={{ filter: `drop-shadow(0 0 10px ${color}88)` }}
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center leading-none">
        <div className="font-display text-[34px] font-bold tabular-nums" style={{ color }}>{percent(v, v > 0 && v < 0.1 ? 1 : 0)}</div>
        <div className="mt-1.5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-mute">risk score</div>
      </div>
    </div>
  );
}
