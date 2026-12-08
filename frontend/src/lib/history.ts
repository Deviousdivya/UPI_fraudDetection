import type { TransactionInput, Verdict } from "./api";

const KEY = "upi-guard-history-v1";
const MAX = 10;

export interface HistoryItem {
  id: string;
  at: string;
  verdict: Verdict;
  risk: number;
  tx: TransactionInput;
}

export function readHistory(): HistoryItem[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addHistory(item: Omit<HistoryItem, "id" | "at">): HistoryItem[] {
  const next = [{ ...item, id: crypto.randomUUID(), at: new Date().toISOString() }, ...readHistory()].slice(0, MAX);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: the result still shows */ }
  return next;
}

export function clearHistory(): void {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
