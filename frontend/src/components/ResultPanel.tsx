import { motion, useReducedMotion } from "motion/react";
import type { Prediction } from "../lib/api";
import { VERDICT } from "../lib/verdict";
import { percent, rupees } from "../lib/format";
import Gauge from "./Gauge";

const hourLabel = (h: number) => `${((h + 11) % 12) + 1}:00 ${h < 12 ? "am" : "pm"}`;

export default function ResultPanel({ result }: { result: Prediction }) {
  const reduce = useReducedMotion();
  const v = VERDICT[result.verdict];
  const maxShare = Math.max(...result.signals.map((s) => s.share), 0.0001);
  const m = result.metrics;
  const stagger = (i: number) => (reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.15 + i * 0.1, duration: 0.5 } });

  return (
    <div className="space-y-5" aria-live="polite">
      <motion.div {...stagger(0)} className={`rounded-3xl border ${v.border} ${v.bg} p-6`}>
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-8">
          <div className="flex-none"><Gauge value={result.risk_score} color={v.color} label={v.label} size={210} /></div>
          <div className="text-center sm:text-left">
            <div className={`font-mono text-[11px] uppercase tracking-[0.16em] ${v.text}`}>{v.label}</div>
            <h3 className="mt-1.5 font-display text-2xl font-bold sm:text-[28px]">{v.headline}</h3>
            <p className="mt-2 text-[14.5px] text-mist">
              {result.decision_source === "rules"
                ? `${result.rules.length === 1 ? "A safety rule" : `${result.rules.length} safety rules`} caught this before the model was even needed. The model alone scored it ${percent(result.model_probability)}.`
                : `The trained model scored this transaction ${percent(result.model_probability)} likely to be fraud, and no safety rule objected.`}
            </p>
          </div>
        </div>
      </motion.div>

      {result.rules.length > 0 && (
        <motion.section {...stagger(1)} className="card p-6" aria-labelledby="rules-h">
          <h4 id="rules-h" className="font-display text-lg font-semibold">What didn&rsquo;t add up</h4>
          <ul className="mt-4 space-y-3">
            {result.rules.map((r) => (
              <li key={r.id} className="flex gap-3 rounded-2xl border border-coral-400/20 bg-coral-400/[0.06] p-4">
                <span className="mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full bg-coral-400/20 text-[13px] font-bold text-coral-400">!</span>
                <div>
                  <div className="font-semibold">{r.title}</div>
                  <div className="mt-0.5 text-[14px] text-mist">{r.detail}</div>
                </div>
              </li>
            ))}
          </ul>
        </motion.section>
      )}

      <motion.section {...stagger(2)} className="card p-6" aria-labelledby="signals-h">
        <h4 id="signals-h" className="font-display text-lg font-semibold">What stood out to the model</h4>
        <p className="mt-1 text-[13.5px] text-mute">The five details that carried the most weight, from how much the model relies on each one and how unusual this value is.</p>
        <ul className="mt-4 space-y-4">
          {result.signals.map((s, i) => (
            <li key={s.feature}>
              <div className="flex items-baseline justify-between gap-3 text-[14.5px]">
                <span className="font-medium">{s.label}</span>
                <span className="font-mono text-[12.5px] text-mute">{percent(s.share, 0)}</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/[0.07]">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: s.direction === "typical" ? "#5b9dff" : v.color }}
                  initial={reduce ? false : { width: 0 }}
                  animate={{ width: `${(s.share / maxShare) * 100}%` }}
                  transition={{ delay: 0.4 + i * 0.08, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
              <div className="mt-1.5 text-[13px] text-mute">{s.explanation}</div>
            </li>
          ))}
        </ul>
      </motion.section>

      <motion.section {...stagger(3)} className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Key numbers">
        {[
          ["Share of balance sent", percent(Math.min(m.amount_ratio, 99.99), m.amount_ratio >= 1 ? 0 : 1)],
          ["Left the sender", rupees(m.sender_balance_change)],
          ["Reached the receiver", rupees(m.receiver_balance_change)],
          ["Time of day", `${hourLabel(m.hour)}${m.is_night ? " · night" : ""}`],
        ].map(([k, val]) => (
          <div key={k} className="rounded-2xl border border-white/[0.08] bg-ink-850/70 p-4">
            <div className="text-[12px] text-mute">{k}</div>
            <div className="mt-1 break-words font-display text-[17px] font-semibold tabular-nums">{val}</div>
          </div>
        ))}
      </motion.section>

      <motion.section {...stagger(4)} className="card p-6" aria-labelledby="advice-h">
        <h4 id="advice-h" className="font-display text-lg font-semibold">What to do next</h4>
        <ul className="mt-3 space-y-2.5">
          {result.advice.map((a) => (
            <li key={a} className="flex gap-3 text-[14.5px] text-mist">
              <span className="mt-2 h-1.5 w-1.5 flex-none rounded-full" style={{ background: v.color }} />
              {a}
            </li>
          ))}
        </ul>
      </motion.section>
    </div>
  );
}
