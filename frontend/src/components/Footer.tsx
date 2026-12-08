import { Link } from "react-router-dom";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="border-t border-white/[0.07] py-12">
      <div className="wrap grid gap-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-mute">
            A fraud check for UPI transactions, built on a Random Forest model and transparent rules. It is a learning and research project, not a bank-grade system, and it never replaces your bank&rsquo;s own protections.
          </p>
        </div>
        <div>
          <h4 className="font-mono text-xs uppercase tracking-[0.14em] text-mute">Explore</h4>
          <ul className="mt-4 space-y-2.5 text-[15px]">
            <li><Link className="text-mist hover:text-white" to="/analyze">Check a transaction</Link></li>
            <li><Link className="text-mist hover:text-white" to="/insights">Model insights</Link></li>
            <li><Link className="text-mist hover:text-white" to="/#faq">Questions</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-mono text-xs uppercase tracking-[0.14em] text-mute">If you have been defrauded</h4>
          <p className="mt-4 text-[15px] leading-relaxed text-mist">
            Call the national cyber-fraud helpline <b className="text-white">1930</b> or report at{" "}
            <a className="text-mint-400 underline underline-offset-4" href="https://cybercrime.gov.in" target="_blank" rel="noreferrer">cybercrime.gov.in</a>.
          </p>
        </div>
      </div>
      <div className="wrap mt-10 flex flex-wrap justify-between gap-3 border-t border-white/[0.06] pt-6 text-[13px] text-mute">
        <span>© {new Date().getFullYear()} UPI Guard. Educational project.</span>
        <a className="hover:text-white" href="https://github.com/Deviousdivya/UPI_fraudDetection" target="_blank" rel="noreferrer">Source on GitHub ↗</a>
      </div>
    </footer>
  );
}
