import { Link } from "react-router-dom";
import Reveal from "../components/Reveal";
import ScanCard from "../components/ScanCard";
import { PRESETS } from "../lib/presets";

const STATS = [
  { value: "2.68 M", label: "transactions the model learned from" },
  { value: "1,046 / 1,047", label: "frauds caught in held-out testing" },
  { value: "0", label: "false alarms in that test" },
  { value: "6", label: "plain-English safety rules on top" },
];

const STEPS = [
  { n: "01", title: "Enter the numbers", text: "The amount, and the sender's and receiver's balances before and after. Pick an example if you just want to see it work." },
  { n: "02", title: "Two checks run at once", text: "Transparent rules look for money that doesn't add up, while a trained Random Forest weighs 13 signals learned from millions of transactions." },
  { n: "03", title: "Get a clear verdict", text: "Safe, take a second look, or likely fraud, with a risk score, the exact reasons, and what to do next." },
];

const FAQ = [
  { q: "Is the transaction data stored?", a: "No. The server checks the numbers and returns an answer without saving or logging them. Your recent checks are kept only in your own browser, and you can clear them at any time." },
  { q: "How accurate is it?", a: "On the held-out test set it caught 1,046 of 1,047 frauds with no false alarms. That test uses PaySim, a simulated dataset, so real-world results will be lower. Treat it as a learning and research tool, not as a guarantee." },
  { q: "Why only payments and transfers?", a: "That is what the model was trained on: PAYMENT and TRANSFER transactions. In the data, nearly all the fraud sits in transfers to a person, so those get the closest scrutiny." },
  { q: "What does “take a second look” mean?", a: "The model did not call it fraud, but it saw enough risk (15% or more) that a person should double-check the receiver before paying." },
  { q: "Can I use this for real money decisions?", a: "Use it to understand and learn. Banks and UPI apps see far more than a handful of balances: devices, locations, history and more. Always verify the receiver, and never share your UPI PIN." },
];

function Check() {
  return <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className="mt-0.5 flex-none"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="#3fe0b5" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export default function Landing() {
  return (
    <>
      {/* ---------------------------------------------------------------- hero */}
      <section className="hero-bg relative overflow-hidden pb-20 pt-12 sm:pt-20">
        <div className="glow left-1/2 top-[-120px] h-[420px] w-[640px] -translate-x-1/2 bg-mint-500/20" />
        <div className="wrap relative grid items-center gap-14 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <Reveal><span className="eyebrow"><span className="h-1.5 w-1.5 rounded-full bg-mint-400" /> Machine learning + transparent rules</span></Reveal>
            <Reveal delay={0.08}>
              <h1 className="mt-6 font-display text-[2.7rem] font-extrabold leading-[1.04] sm:text-6xl lg:text-[4.2rem]">
                Know if a UPI payment is safe <span className="gradient-text">before the money moves.</span>
              </h1>
            </Reveal>
            <Reveal delay={0.16}>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-mist">
                UPI Guard checks a transaction with a trained Random Forest and clear safety rules, then tells you in plain language whether it looks safe, needs a second look, or looks like fraud, and exactly why.
              </p>
            </Reveal>
            <Reveal delay={0.24}>
              <div className="mt-9 flex flex-wrap gap-3.5">
                <Link to="/analyze" className="btn btn-primary">Check a transaction <span aria-hidden="true">→</span></Link>
                <Link to="/#how" className="btn btn-ghost">See how it works</Link>
              </div>
            </Reveal>
            <Reveal delay={0.32}>
              <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-2.5 text-[14.5px] text-mist">
                {["No sign-up", "Nothing stored on the server", "Answers in under a second"].map((t) => <li key={t} className="flex items-center gap-2"><Check />{t}</li>)}
              </ul>
            </Reveal>
          </div>
          <Reveal delay={0.2} y={30}><ScanCard /></Reveal>
        </div>
      </section>

      {/* ---------------------------------------------------------------- numbers */}
      <section className="border-y border-white/[0.07] bg-ink-900/60 py-10">
        <div className="wrap">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
            {STATS.map((s, i) => (
              <Reveal key={s.label} delay={i * 0.07}>
                <div>
                  <dd className="font-display text-3xl font-bold tabular-nums text-white sm:text-4xl">{s.value}</dd>
                  <dt className="mt-1.5 max-w-[16rem] text-[14px] leading-snug text-mute">{s.label}</dt>
                </div>
              </Reveal>
            ))}
          </dl>
          <p className="mt-7 text-[12.5px] text-mute">Measured on a held-out 25% of PaySim, a simulated payments dataset, so real-world performance will differ. <Link to="/insights" className="text-mint-400 underline underline-offset-4">See the full numbers</Link>.</p>
        </div>
      </section>

      {/* ---------------------------------------------------------------- how it works */}
      <section id="how" className="py-20 sm:py-28">
        <div className="wrap">
          <Reveal className="max-w-2xl">
            <span className="eyebrow">How it works</span>
            <h2 className="mt-4 font-display text-4xl font-bold sm:text-5xl">From numbers to a clear answer in three steps.</h2>
          </Reveal>
          <ol className="mt-12 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 0.1}>
                <li className="card group h-full p-7 transition duration-300 hover:-translate-y-1.5 hover:border-mint-400/30">
                  <div className="font-mono text-sm text-mint-400">{s.n}</div>
                  <h3 className="mt-5 font-display text-xl font-semibold">{s.title}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-mist">{s.text}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------------------------------------------------------------- two lines of defence */}
      <section className="bg-ink-900/60 py-20 sm:py-28">
        <div className="wrap">
          <Reveal className="max-w-2xl">
            <span className="eyebrow">Two lines of defence</span>
            <h2 className="mt-4 font-display text-4xl font-bold sm:text-5xl">Rules you can read. A model that has seen millions.</h2>
            <p className="mt-5 text-lg text-mist">Each catches what the other can miss, and the result always tells you which one made the call.</p>
          </Reveal>
          <div className="mt-12 grid gap-5 lg:grid-cols-2">
            <Reveal>
              <div className="card h-full p-8">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-400/12 font-display text-xl font-bold text-amber-400">R</div>
                <h3 className="mt-5 font-display text-2xl font-semibold">Safety rules</h3>
                <p className="mt-2 text-mist">Simple checks that money behaves the way money should.</p>
                <ul className="mt-6 space-y-3 text-[15px] text-mist">
                  {["The amount can't be more than the sender has", "The sender's balance must fall by the amount sent", "The receiver can't gain more than was sent", "A transfer must actually arrive at the receiver"].map((t) => <li key={t} className="flex gap-3"><Check />{t}</li>)}
                </ul>
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="card h-full p-8">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-mint-400/12 font-display text-xl font-bold text-mint-400">ML</div>
                <h3 className="mt-5 font-display text-2xl font-semibold">Random Forest model</h3>
                <p className="mt-2 text-mist">100 decision trees voting on 13 signals learned from 2.68 million transactions.</p>
                <ul className="mt-6 space-y-3 text-[15px] text-mist">
                  {["Sees patterns too subtle to write as rules", "Looks at time of day, amount and balance changes together", "Gives a probability, not just yes or no", "Explains which signals mattered most"].map((t) => <li key={t} className="flex gap-3"><Check />{t}</li>)}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- try it */}
      <section className="py-20 sm:py-28">
        <div className="wrap">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <span className="eyebrow">Try it in one click</span>
              <h2 className="mt-4 font-display text-4xl font-bold sm:text-5xl">See it react to real-looking cases.</h2>
            </div>
            <Link to="/analyze" className="btn btn-ghost">Enter your own →</Link>
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PRESETS.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.08}>
                <Link to={`/analyze?preset=${p.id}`} className="card group flex h-full flex-col p-6 transition duration-300 hover:-translate-y-1.5 hover:border-mint-400/40 hover:shadow-glow">
                  <h3 className="font-display text-lg font-semibold">{p.title}</h3>
                  <p className="mt-2 flex-1 text-[14.5px] text-mist">{p.blurb}</p>
                  <span className="mt-5 inline-flex items-center gap-2 text-[14px] font-semibold text-mint-400">Run this check <span className="transition group-hover:translate-x-1" aria-hidden="true">→</span></span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- faq */}
      <section id="faq" className="bg-ink-900/60 py-20 sm:py-28">
        <div className="wrap grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal>
            <span className="eyebrow">Questions</span>
            <h2 className="mt-4 font-display text-4xl font-bold">Straight answers.</h2>
            <p className="mt-4 text-mist">Including the honest limits of a project like this.</p>
          </Reveal>
          <div className="space-y-3">
            {FAQ.map((f, i) => (
              <Reveal key={f.q} delay={i * 0.05}>
                <details className="group card px-6 py-5 open:border-mint-400/25">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span className="grid h-8 w-8 flex-none place-items-center rounded-full border border-white/12 text-lg text-mint-400 transition group-open:rotate-45" aria-hidden="true">+</span>
                  </summary>
                  <p className="mt-3 text-[15px] leading-relaxed text-mist">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- cta */}
      <section className="py-20 sm:py-24">
        <div className="wrap">
          <Reveal>
            <div className="relative overflow-hidden rounded-[2rem] border border-mint-400/20 bg-gradient-to-br from-ink-800 to-ink-900 px-6 py-14 text-center sm:px-14">
              <div className="glow -top-24 left-1/2 h-56 w-[28rem] -translate-x-1/2 bg-mint-500/25" />
              <h2 className="relative font-display text-3xl font-bold sm:text-5xl">Check a payment before you trust it.</h2>
              <p className="relative mx-auto mt-4 max-w-xl text-lg text-mist">It takes ten seconds, costs nothing, and could save you from a very bad day.</p>
              <Link to="/analyze" className="btn btn-primary relative mt-8">Check a transaction <span aria-hidden="true">→</span></Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
