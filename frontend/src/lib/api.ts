export type TxType = "PAYMENT" | "TRANSFER";

export interface TransactionInput {
  type: TxType;
  amount: number;
  oldbalanceOrg: number;
  newbalanceOrig: number;
  oldbalanceDest: number;
  newbalanceDest: number;
  hour?: number | null;
}

export type Verdict = "safe" | "review" | "fraud";

export interface RuleHit { id: string; title: string; detail: string }
export interface Signal { feature: string; label: string; value: number; share: number; direction: "high" | "low" | "typical"; explanation: string }

export interface Prediction {
  verdict: Verdict;
  is_fraud: boolean;
  risk_score: number;
  model_probability: number;
  decision_source: "rules" | "model";
  rules: RuleHit[];
  signals: Signal[];
  metrics: Record<string, number>;
  advice: string[];
  features: Record<string, number | string>;
}

export interface ModelInfo {
  name: string;
  algorithm: string;
  dataset: { name: string; note: string; total_rows: number; fraud_rows: number; rows_used: number; types_used: string[]; test_fraction: number; test_rows: number; test_fraud_rows: number };
  comparison: { model: string; caught: number; missed: number; false_alarms: number; note: string; selected?: boolean }[];
  confusion_matrix: { true_negative: number; false_positive: number; false_negative: number; true_positive: number };
  feature_importance: { feature: string; label: string; importance: number }[];
  n_features: number;
  n_trees: number;
}

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { headers: { "Content-Type": "application/json" }, ...init });
  } catch {
    throw new ApiError("Could not reach the server. Check your connection and try again.", 0);
  }
  if (!res.ok) {
    let message = "Something went wrong. Please try again.";
    try {
      const body = await res.json();
      if (res.status === 422 && Array.isArray(body.detail)) message = "Some of the numbers are not valid. Check the highlighted fields.";
      else if (typeof body.detail === "string") message = body.detail;
    } catch { /* keep the default message */ }
    throw new ApiError(message, res.status);
  }
  return res.json() as Promise<T>;
}

export const predict = (tx: TransactionInput) => request<Prediction>("/api/predict", { method: "POST", body: JSON.stringify(tx) });
export const getModelInfo = () => request<ModelInfo>("/api/model");
