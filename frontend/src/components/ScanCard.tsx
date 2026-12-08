import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { VERDICT } from "../lib/verdict";
import type { Verdict } from "../lib/api";
import { rupees } from "../lib/format";
import Gauge from "./Gauge";

/** The hero illustration: a made-up payment being checked, alternating between a safe one and a fraudulent one. */
const DEMOS: { who: string; note: string; amount: number; verdict: Verdict; score: number; steps: string[]; reason: string }[] = [
  { who: "Café payment", note: "Merchant · 1:12 pm", amount: 450, verdict: "safe", score: 0.01, steps: ["Balances add up", "Amount is a small share of the balance", "Model score is very low"], reason: "Nothing unusual stands out." },
  { who: "Transfer to a new account", note: "Person · 3:04 am", amount: 84000, verdict: "fraud", score: 1, steps: ["Whole balance leaves the account", "Nothing arrives at the receiver", "Late-night transfer"], reason: "Receiver's balance did not change." },
];

export default function ScanCard() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => setI((n) => (n + 1) % DEMOS.length), 5200);
    return () => clearInterval(id);
  }, [reduce]);
  const d = DEMOS[i];
  const v = VERDICT[d.verdict];

  return (
    <div className="relative mx-auto w-full max-w-[420px]" aria-hidden="true">
      <div className="glow -left-10 top-10 h-56 w-56 bg-mint-500/30" />
      <div className="glow -right-8 bottom-0 h-56 w-56 bg-azure-400/25" />
      <div className="float relative">
        <div className="card relative overflow-hidden p-6">
          <div className="scan-line pointer-events-none absolute inset-x-0 z-10 h-px bg-gradient-to-r from-transparent via-mint-400 to-transparent" />
          <div className="flex items-center justify-between">
            <span className="rounded-full border border-white/10 px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-mute">Example</span>
            <span className="flex items-center gap-2 font-mono text-[11px] text-mute"><span className="pulse-ring h-2 w-2 rounded-full bg-mint-400" /> checking</span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.45 }}>
              <div className="mt-5">
                <div className="text-sm text-mute">{d.note}</div>
                <div className="mt-1 font-display text-lg font-semibold">{d.who}</div>
                <div className="mt-1 font-display text-4xl font-bold tabular-nums">{rupees(d.amount)}</div>
              </div>

              <div className="mt-5 flex justify-center"><Gauge value={d.score} color={v.color} label={v.label} size={230} /></div>

              <div className={`mt-4 rounded-2xl border ${v.border} ${v.bg} px-4 py-3 text-center`}>
                <div className={`font-display text-lg font-bold ${v.text}`}>{v.label}</div>
                <div className="text-[13px] text-mist">{d.reason}</div>
              </div>

              <ul className="mt-4 space-y-2">
                {d.steps.map((s, k) => (
                  <motion.li key={s} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + k * 0.25 }} className="flex items-center gap-2.5 text-[13.5px] text-mist">
                    <span className="grid h-5 w-5 place-items-center rounded-full text-[11px]" style={{ background: `${v.color}22`, color: v.color }}>{d.verdict === "safe" ? "✓" : "!"}</span>
                    {s}
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
