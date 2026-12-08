import type { Verdict } from "./api";

export const VERDICT: Record<Verdict, { label: string; headline: string; color: string; text: string; bg: string; border: string }> = {
  safe: { label: "Looks safe", headline: "This payment looks safe", color: "#3fe0b5", text: "text-mint-400", bg: "bg-mint-400/10", border: "border-mint-400/30" },
  review: { label: "Take a second look", headline: "Worth a second look before you pay", color: "#ffbe55", text: "text-amber-400", bg: "bg-amber-400/10", border: "border-amber-400/30" },
  fraud: { label: "Likely fraud", headline: "This looks like fraud", color: "#ff6b7a", text: "text-coral-400", bg: "bg-coral-400/10", border: "border-coral-400/30" },
};
