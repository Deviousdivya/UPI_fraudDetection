import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "../components/Reveal";
import { getModelInfo, type ModelInfo } from "../lib/api";
import { num, percent } from "../lib/format";

export default function Insights() {
  const [info, setInfo] = useState<ModelInfo | null>(null);
  const [error, setError] = useState("");
  const load = () => { setError(""); getModelInfo().then(setInfo).catch((e) => setError(e.message || "Could not load the model details.")); };
  useEffect(load, []);

  if (error) return (
    <div className="wrap py-24 text-center">
      <p className="text-lg text-mist">{error}</p>
      <button className="btn btn-ghost mt-6" onClick={load}>Try again</button>
    </div>
  );
  if (!info) return (
    <div className="wrap space-y-5 py-14" aria-busy="true"><div className="skeleton h-14 w-2/3 rounded-2xl" /><div className="skeleton h-40 rounded-3xl" /><div className="skeleton h-64 rounded-3xl" /></div>
  );

  const d = info.dataset;
  const cm = info.confusion_matrix;
  const funnel = [
    { label: "All transactions in PaySim", value: d.total_rows, note: `${num(d.fraud_rows)} are fraud (${percent(d.fraud_rows / d.total_rows, 2)})` },
    { label: `Used for the model (${d.types_used.join(" + ")})`, value: d.rows_used, note: "Other types were left out" },
    { label: "Held back for testing (25%)", value: d.test_rows, note: `${num(d.test_fraud_rows)} of them are fraud` },
  ];
  const maxImp = Math.max(...info.feature_importance.map((f) => f.importance));

  return (
    <div className="wrap py-10 sm:py-14">
      <Reveal className="max-w-3xl">
        <span className="eyebrow">Model insights</span>
        <h1 className="mt-4 font-display text-4xl font-bold sm:text-5xl">What the model learned from, and how well it did.</h1>
        <p className="mt-4 text-[17px] text-mist">{info.algorithm}. Every number below comes from the project&rsquo;s training notebook, not from marketing.</p>
      </Reveal>

      {/* funnel */}
      <section className="mt-12" aria-labelledby="data-h">
        <h2 id="data-h" className="font-display text-2xl font-bold">The data</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {funnel.map((f, i) => (
            <Reveal key={f.label} delay={i * 0.08}>
              <div className="card h-full p-6">
                <div className="text-[13.5px] text-mist">{f.label}</div>
                <div className="mt-2 font-display text-3xl font-bold tabular-nums">{num(f.value)}</div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-mint-400" style={{ width: `${Math.max(3, (f.value / d.total_rows) * 100)}%` }} /></div>
                <div className="mt-2.5 text-[13px] text-mute">{f.note}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* comparison */}
      <section className="mt-14" aria-labelledby="cmp-h">
        <h2 id="cmp-h" className="font-display text-2xl font-bold">Three models, one test</h2>
        <p className="mt-1.5 max-w-2xl text-[15px] text-mute">Each was tried on the same {num(d.test_rows)} unseen transactions, {num(d.test_fraud_rows)} of which were fraud.</p>
        <div className="mt-5 space-y-4">
          {info.comparison.map((m, i) => (
            <Reveal key={m.model} delay={i * 0.08}>
              <div className={`card p-6 ${m.selected ? "!border-mint-400/40 shadow-glow" : ""}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold">{m.model} {m.selected && <span className="ml-2 rounded-full bg-mint-400/15 px-2.5 py-0.5 align-middle font-mono text-[10.5px] uppercase tracking-wider text-mint-300">used here</span>}</h3>
                    <p className="text-[13.5px] text-mute">{m.note}</p>
                  </div>
                  <div className="flex gap-6 text-right text-[13px] text-mute">
                    <div><div className="font-display text-xl font-bold tabular-nums text-white">{num(m.caught)}</div>frauds caught</div>
                    <div><div className="font-display text-xl font-bold tabular-nums text-coral-400">{num(m.missed)}</div>missed</div>
                    <div><div className="font-display text-xl font-bold tabular-nums text-amber-400">{m.false_alarms}</div>false alarms</div>
                  </div>
                </div>
                <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-white/[0.07]" role="img" aria-label={`${m.caught} caught, ${m.missed} missed`}>
                  <div className="bg-mint-400" style={{ width: `${(m.caught / d.test_fraud_rows) * 100}%` }} />
                  <div className="bg-coral-400" style={{ width: `${(m.missed / d.test_fraud_rows) * 100}%` }} />
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* matrix + importance */}
      <div className="mt-14 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="card p-6 sm:p-8" aria-labelledby="cm-h">
          <h2 id="cm-h" className="font-display text-2xl font-bold">Final model, in four boxes</h2>
          <div className="mt-6 grid grid-cols-2 gap-3 text-center">
            {[
              ["Legitimate, passed", cm.true_negative, "border-mint-400/25 bg-mint-400/[0.07]"],
              ["Legitimate, wrongly flagged", cm.false_positive, "border-white/10 bg-white/[0.03]"],
              ["Fraud, missed", cm.false_negative, "border-white/10 bg-white/[0.03]"],
              ["Fraud, caught", cm.true_positive, "border-mint-400/25 bg-mint-400/[0.07]"],
            ].map(([k, v, cls]) => (
              <div key={k as string} className={`rounded-2xl border p-5 ${cls}`}>
                <div className="font-display text-3xl font-bold tabular-nums">{num(v as number)}</div>
                <div className="mt-1.5 text-[13px] text-mist">{k}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-6 sm:p-8" aria-labelledby="fi-h">
          <h2 id="fi-h" className="font-display text-2xl font-bold">What the model pays attention to</h2>
          <p className="mt-1.5 text-[14px] text-mute">Share of the model&rsquo;s decisions each signal accounts for, over all {info.n_trees} trees.</p>
          <ul className="mt-5 space-y-3">
            {info.feature_importance.map((f) => (
              <li key={f.feature} className="grid grid-cols-[minmax(0,8.5rem)_1fr_2.75rem] items-center gap-3 text-[13.5px] sm:grid-cols-[minmax(0,12rem)_1fr_2.75rem]">
                <span className="leading-snug text-mist">{f.label}</span>
                <span className="h-2 overflow-hidden rounded-full bg-white/[0.07]"><span className="block h-full rounded-full bg-gradient-to-r from-mint-500 to-azure-400" style={{ width: `${(f.importance / maxImp) * 100}%` }} /></span>
                <span className="text-right font-mono text-mute">{percent(f.importance, 0)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-14 rounded-3xl border border-amber-400/25 bg-amber-400/[0.06] p-7 sm:p-9" aria-labelledby="caution-h">
        <h2 id="caution-h" className="font-display text-2xl font-bold text-amber-400">Read these numbers carefully</h2>
        <ul className="mt-4 space-y-3 text-[15px] leading-relaxed text-mist">
          <li>{d.note} Real fraud is messier, so the near-perfect scores here are not what you would see on live UPI traffic.</li>
          <li>The model only sees the amount, the four balances, the time and the type of payment. Banks use far more: devices, locations, behaviour over time and more.</li>
          <li>It was trained on {d.types_used.join(" and ")} transactions only, which is why those are the only types you can check.</li>
          <li>That is the reason for the safety rules: a clear, readable check that does not depend on what the model happened to learn.</li>
        </ul>
        <Link to="/analyze" className="btn btn-primary mt-7">Try the checker</Link>
      </section>
    </div>
  );
}
