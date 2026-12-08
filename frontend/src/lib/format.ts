const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
const plain = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat("en-IN");

export const rupees = (n: number) => inr.format(n);
export const num = (n: number) => compact.format(n);
export const grouped = (n: number) => plain.format(n);
export const percent = (n: number, digits = 1) => `${(n * 100).toFixed(digits)}%`;

/** "12,34,567.5" or "1234567.5" -> 1234567.5; empty or invalid -> NaN */
export function parseAmount(text: string): number {
  const cleaned = text.replace(/[₹,\s]/g, "");
  return cleaned === "" ? NaN : Number(cleaned);
}

export function timeAgo(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
