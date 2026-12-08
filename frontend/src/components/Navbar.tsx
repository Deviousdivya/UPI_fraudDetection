import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import Logo from "./Logo";

const links = [
  { to: "/#how", label: "How it works", hash: true },
  { to: "/analyze", label: "Check a transaction" },
  { to: "/insights", label: "Model insights" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  const item = "rounded-full px-4 py-2 text-[14.5px] font-medium text-mist transition hover:bg-white/[0.06] hover:text-white";

  return (
    <header className={`sticky top-0 z-50 transition ${scrolled || open ? "border-b border-white/[0.07] bg-ink-950/80 backdrop-blur-xl" : "border-b border-transparent"}`}>
      <div className="wrap flex h-[68px] items-center justify-between gap-6">
        <Link to="/" aria-label="UPI Guard home"><Logo /></Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links.map((l) =>
            l.hash ? (
              <Link key={l.to} to={l.to} className={item}>{l.label}</Link>
            ) : (
              <NavLink key={l.to} to={l.to} className={({ isActive }) => `${item} ${isActive ? "bg-white/[0.07] !text-white" : ""}`}>{l.label}</NavLink>
            ),
          )}
        </nav>

        <Link to="/analyze" className="btn btn-primary hidden !min-h-10 !px-5 !text-[14px] md:inline-flex">Check now</Link>
        <button className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold md:hidden" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>
          {open ? "Close" : "Menu"}
        </button>
      </div>

      {open && (
        <div id="mobile-menu" className="wrap flex flex-col gap-1 pb-5 md:hidden">
          {links.map((l) => (
            <Link key={l.to} to={l.to} className="rounded-2xl px-3 py-3.5 font-display text-xl font-semibold text-white hover:bg-white/[0.05]">{l.label}</Link>
          ))}
          <Link to="/analyze" className="btn btn-primary mt-3">Check a transaction</Link>
        </div>
      )}
    </header>
  );
}
