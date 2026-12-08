import type { TransactionInput } from "./api";

export interface Preset {
  id: string;
  title: string;
  blurb: string;
  tx: TransactionInput;
}

/** Ready-made examples so anyone can see the system react without inventing numbers. */
export const PRESETS: Preset[] = [
  {
    id: "everyday",
    title: "Everyday payment",
    blurb: "A ₹450 café bill paid to a merchant.",
    tx: { type: "PAYMENT", amount: 450, oldbalanceOrg: 12300, newbalanceOrig: 11850, oldbalanceDest: 0, newbalanceDest: 0, hour: 13 },
  },
  {
    id: "transfer",
    title: "Normal transfer",
    blurb: "₹5,000 sent to a friend; both balances move correctly.",
    tx: { type: "TRANSFER", amount: 5000, oldbalanceOrg: 50000, newbalanceOrig: 45000, oldbalanceDest: 10000, newbalanceDest: 15000, hour: 18 },
  },
  {
    id: "drain",
    title: "Account drain",
    blurb: "The whole balance leaves at 3 am and nothing arrives.",
    tx: { type: "TRANSFER", amount: 84000, oldbalanceOrg: 84000, newbalanceOrig: 0, oldbalanceDest: 0, newbalanceDest: 0, hour: 3 },
  },
  {
    id: "mismatch",
    title: "Numbers don't add up",
    blurb: "₹1,000 is sent but the balances tell another story.",
    tx: { type: "TRANSFER", amount: 1000, oldbalanceOrg: 50000, newbalanceOrig: 49900, oldbalanceDest: 0, newbalanceDest: 5000, hour: 15 },
  },
];

export const presetById = (id: string | null) => PRESETS.find((p) => p.id === id);
