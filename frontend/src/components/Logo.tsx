export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 font-display text-[19px] font-bold tracking-tight ${className}`}>
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="#111a30" stroke="rgba(255,255,255,0.1)" />
        <path d="M16 6 25 9.5v6.3c0 5.1-3.6 8.6-9 10.7-5.4-2.1-9-5.6-9-10.7V9.5Z" fill="#3fe0b5" />
        <path d="m11.6 16 3 3 5.8-6" fill="none" stroke="#0a0f1d" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      UPI&nbsp;Guard
    </span>
  );
}
