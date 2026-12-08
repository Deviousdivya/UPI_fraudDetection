import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ResultPanel from "../components/ResultPanel";
import { ApiError, predict, type Prediction, type TransactionInput, type TxType } from "../lib/api";
import { grouped, parseAmount, rupees, timeAgo } from "../lib/format";
import { addHistory, clearHistory, readHistory, type HistoryItem } from "../lib/history";
import { PRESETS, presetById } from "../lib/presets";
import { VERDICT } from "../lib/verdict";

type Form = { type: TxType; amount: string; oldO: string; newO: string; oldD: string; newD: string; hour: string }; // hour: "now" or "0".."23"

const EMPTY: Form = { type: "TRANSFER", amount: "", oldO: "", newO: "", oldD: "", newD: "", hour: "now" };
const fromTx = (t: TransactionInput): Form => ({
  type: t.type, amount: grouped(t.amount), oldO: grouped(t.oldbalanceOrg), newO: grouped(t.newbalanceOrig), oldD: grouped(t.oldbalanceDest), newD: grouped(t.newbalanceDest),
  hour: t.hour == null ? "now" : String(t.hour),
});

function MoneyField({ id, label, hint, value, onChange, error, action }: {
  id: string; label: string; hint?: string; value: string; onChange: (v: string) => void; error?: string; action?: { label: string; run: () => void };
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-end justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium text-mist">{label}</label>
        {action && <button type="button" onClick={action.run} className="text-[12px] font-medium text-mint-400 underline-offset-4 hover:underline">{action.label}</button>}
      </div>
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mute">₹</span>
        <input
          id={id} inputMode="decimal" autoComplete="off" value={value} placeholder="0"
          onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))}
          onBlur={() => { const n = parseAmount(value); if (Number.isFinite(n) && n >= 0) onChange(grouped(n)); }}
          aria-invalid={!!error} aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          className={`field pl-9 font-mono tabular-nums ${error ? "!border-coral-400/70" : ""}`}
        />
      </div>
      {error ? <p id={`${id}-err`} className="mt-1.5 text-[12.5px] text-coral-400">{error}</p> : hint ? <p id={`${id}-hint`} className="mt-1.5 text-[12.5px] text-mute">{hint}</p> : null}
    </div>
  );
}

export default function Analyze() {
  const [params] = useSearchParams();
  const [form, setForm] = useState<Form>(EMPTY);
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Prediction | null>(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<HistoryItem[]>(() => readHistory());
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setForm((f) => ({ ...f, [k]: v })); setActivePreset(null); };

  useEffect(() => {
    const p = presetById(params.get("preset"));
    if (p) { setForm(fromTx(p.tx)); setActivePreset(p.id); }
  }, [params]);

  const n = useMemo(() => ({ amount: parseAmount(form.amount), oldO: parseAmount(form.oldO), newO: parseAmount(form.newO), oldD: parseAmount(form.oldD), newD: parseAmount(form.newD) }), [form]);
  const errors = useMemo(() => {
    const e: Partial<Record<keyof typeof n, string>> = {};
    if (!(n.amount > 0)) e.amount = form.amount === "" ? "Enter the amount being sent." : "The amount must be more than zero.";
    (["oldO", "newO", "oldD", "newD"] as const).forEach((k) => { if (!(n[k] >= 0)) e[k] = form[k] === "" ? "Enter a balance (0 if empty)." : "Use a number of zero or more."; });
    return e;
  }, [n, form]);
  const valid = Object.keys(errors).length === 0;
  const isPayment = form.type === "PAYMENT";

  const run = async (tx: TransactionInput) => {
    setLoading(true); setError(""); setResult(null);
    if (window.matchMedia("(max-width: 1023px)").matches) setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    try {
      const out = await predict(tx);
      setResult(out);
      setHistory(addHistory({ verdict: out.verdict, risk: out.risk_score, tx }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!valid) return;
    run({
      type: form.type, amount: n.amount, oldbalanceOrg: n.oldO, newbalanceOrig: n.newO, oldbalanceDest: n.oldD, newbalanceDest: n.newD,
      hour: form.hour === "now" ? null : Number(form.hour),
    });
  };

  const show = (k: keyof typeof n) => (touched ? errors[k] : undefined);

  return (
    <div className="wrap py-10 sm:py-14">
      <div className="max-w-2xl">
        <span className="eyebrow">Check a transaction</span>
        <h1 className="mt-4 font-display text-4xl font-bold sm:text-5xl">Enter the numbers. Get a clear answer.</h1>
        <p className="mt-4 text-[17px] text-mist">Use a ready-made example to see how it reacts, or type the balances from a real payment. Nothing you enter is stored on the server.</p>
      </div>

      <div className="mt-8 flex flex-wrap gap-2.5" role="group" aria-label="Examples">
        {PRESETS.map((p) => (
          <button key={p.id} type="button" onClick={() => { setForm(fromTx(p.tx)); setActivePreset(p.id); setTouched(false); setResult(null); setError(""); }}
            className={`rounded-full border px-4 py-2 text-left text-[14px] font-medium transition hover:-translate-y-0.5 ${activePreset === p.id ? "border-mint-400/70 bg-mint-400/10 text-mint-300" : "border-white/12 bg-white/[0.03] text-mist hover:border-white/30"}`}
            title={p.blurb}>
            {p.title}
          </button>
        ))}
      </div>
      {activePreset && <p className="mt-3 text-[14px] text-mute">{presetById(activePreset)?.blurb} Press &ldquo;Check this transaction&rdquo; to see the result.</p>}

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <form onSubmit={submit} noValidate className="card space-y-6 p-6 sm:p-8" aria-label="Transaction details">
          <fieldset>
            <legend className="label">Type of payment</legend>
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-ink-900 p-1.5" role="radiogroup">
              {([["TRANSFER", "To a person", "Transfer"], ["PAYMENT", "To a merchant", "Payment"]] as const).map(([val, sub, name]) => (
                <button key={val} type="button" role="radio" aria-checked={form.type === val} onClick={() => set("type", val)}
                  className={`rounded-xl px-4 py-2.5 text-left transition ${form.type === val ? "bg-ink-700 text-white shadow" : "text-mute hover:text-white"}`}>
                  <div className="text-[14.5px] font-semibold">{name}</div>
                  <div className="text-[12px] opacity-80">{sub}</div>
                </button>
              ))}
            </div>
          </fieldset>

          <MoneyField id="amount" label="Amount sent" value={form.amount} onChange={(v) => set("amount", v)} error={show("amount")} />

          <div>
            <div className="mb-3 flex items-center gap-3"><span className="font-mono text-[11px] uppercase tracking-[0.14em] text-mute">Sender</span><span className="h-px flex-1 bg-white/[0.08]" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <MoneyField id="oldO" label="Balance before" value={form.oldO} onChange={(v) => set("oldO", v)} error={show("oldO")} />
              <MoneyField id="newO" label="Balance after" value={form.newO} onChange={(v) => set("newO", v)} error={show("newO")}
                action={Number.isFinite(n.amount) && Number.isFinite(n.oldO) && n.oldO >= n.amount ? { label: "Fill expected", run: () => set("newO", grouped(n.oldO - n.amount)) } : undefined} />
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center gap-3"><span className="font-mono text-[11px] uppercase tracking-[0.14em] text-mute">Receiver</span><span className="h-px flex-1 bg-white/[0.08]" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <MoneyField id="oldD" label="Balance before" value={form.oldD} onChange={(v) => set("oldD", v)} error={show("oldD")}
                hint={isPayment ? "Merchants usually show 0." : undefined} />
              <MoneyField id="newD" label="Balance after" value={form.newD} onChange={(v) => set("newD", v)} error={show("newD")}
                action={!isPayment && Number.isFinite(n.amount) && Number.isFinite(n.oldD) ? { label: "Fill expected", run: () => set("newD", grouped(n.oldD + n.amount)) } : undefined} />
            </div>
          </div>

          <div>
            <label htmlFor="hour" className="label">Time of the transaction</label>
            <select id="hour" className="field" value={form.hour} onChange={(e) => set("hour", e.target.value)}>
              <option value="now">Right now (India time)</option>
              {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{`${((h + 11) % 12) + 1}:00 ${h < 12 ? "am" : "pm"}${h < 6 ? " · night" : ""}`}</option>)}
            </select>
          </div>

          <button className="btn btn-primary w-full" type="submit" disabled={loading}>
            {loading ? (<><span className="h-4 w-4 animate-spin rounded-full border-2 border-ink-950/30 border-t-ink-950" /> Checking…</>) : "Check this transaction"}
          </button>
          {touched && !valid && <p className="text-center text-[13px] text-coral-400" role="alert">Fix the highlighted fields and try again.</p>}
        </form>

        <div ref={resultRef} className="scroll-mt-24 lg:sticky lg:top-24">
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div key="load" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4" aria-busy="true" aria-label="Checking the transaction">
                <div className="skeleton h-52 rounded-3xl" /><div className="skeleton h-40 rounded-3xl" /><div className="skeleton h-28 rounded-3xl" />
              </motion.div>
            ) : error ? (
              <motion.div key="err" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card border-coral-400/30 p-8 text-center" role="alert">
                <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-coral-400/15 text-xl text-coral-400">!</div>
                <h3 className="font-display text-xl font-semibold">We couldn&rsquo;t check that</h3>
                <p className="mt-2 text-mist">{error}</p>
              </motion.div>
            ) : result ? (
              <motion.div key={result.risk_score + result.verdict + history.length} initial={{ opacity: 0 }} animate={{ opacity: 1 }}><ResultPanel result={result} /></motion.div>
            ) : (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card flex min-h-[420px] flex-col items-center justify-center p-10 text-center">
                <div className="relative mb-6 grid h-20 w-20 place-items-center rounded-3xl border border-mint-400/25 bg-mint-400/10">
                  <svg viewBox="0 0 32 32" width="38" height="38" aria-hidden="true"><path d="M16 5 25 8.6v7c0 5.4-3.7 9-9 11-5.3-2-9-5.600-9-11v-7Z" fill="none" stroke="#3fe0b5" strokeWidth="1.8" strokeLinejoin="round" /><path d="m11.6 16 3 3 5.800-6" fill="none" stroke="#3fe0b5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  <span className="pulse-ring absolute inset-0 rounded-3xl" />
                </div>
                <h3 className="font-display text-2xl font-semibold">Your result will appear here</h3>
                <p className="mt-2 max-w-sm text-mist">You&rsquo;ll see a verdict, a risk score, the reasons behind it and what to do next.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <section className="mt-14" aria-labelledby="history-h">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="history-h" className="font-display text-2xl font-bold">Your recent checks</h2>
            <p className="mt-1 text-[14px] text-mute">Kept only in this browser. Click one to run it again.</p>
          </div>
          {history.length > 0 && <button className="text-sm font-medium text-mint-400 underline underline-offset-4" onClick={() => { clearHistory(); setHistory([]); }}>Clear</button>}
        </div>
        {history.length === 0 ? (
          <div className="mt-5 rounded-3xl border border-dashed border-white/12 p-8 text-center text-mute">No checks yet. Try one of the examples above.</div>
        ) : (
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {history.map((h) => (
              <li key={h.id}>
                <button onClick={() => { setForm(fromTx(h.tx)); setActivePreset(null); setTouched(false); window.scrollTo({ top: 0, behavior: "smooth" }); run(h.tx); }}
                  className="flex w-full items-center gap-4 rounded-2xl border border-white/[0.08] bg-ink-850/70 p-4 text-left transition hover:-translate-y-0.5 hover:border-white/25">
                  <span className="h-3 w-3 flex-none rounded-full" style={{ background: VERDICT[h.verdict].color, boxShadow: `0 0 12px ${VERDICT[h.verdict].color}88` }} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold tabular-nums">{rupees(h.tx.amount)} <span className="font-normal text-mute">· {h.tx.type === "PAYMENT" ? "payment" : "transfer"}</span></span>
                    <span className="block text-[13px] text-mute">{VERDICT[h.verdict].label} · {timeAgo(h.at)}</span>
                  </span>
                  <span className="text-mute" aria-hidden="true">↻</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
