/* Formatos das respostas da API usadas no painel. */

export type Dataset = { id: string; name: string; type: "static" | "dynamic"; feature_schema?: string | null };

export type DatasetStats = Dataset & { stats: Record<string, number>; total_samples: number };

export type Reason = { code: string; message: string; severity: "error" | "suspect" | "info" };

export type QuarantineItem = {
  id: string;
  dataset_id: string;
  label: string;
  kind: "static" | "dynamic";
  user_id?: string | null;
  reasons: Reason[];
  scores: {
    similarity?: { z_own?: number; nearest_label?: string | null; z_nearest?: number | null };
    model?: { model?: string; predicted?: string; confidence?: number; label_prob?: number };
  };
  created_at: string;
  features?: number[];
};

export type ModelPart = {
  id: string;
  name: string;
  type: "static" | "dynamic";
  accuracy: number | null;
  classification_report?: string | null;
  total_samples_trained?: number;
  updated_at?: string;
  feature_schema?: string | null;
};

export type ModelGroup = {
  id: string;
  name: string;
  static_model: ModelPart | null;
  dynamic_model: ModelPart | null;
  total_samples: number;
};

export type Metrics = {
  evaluated: boolean;
  n: number;
  accuracy: number | null;
  labels: string[];
  matrix: number[][];
  per_class: Record<string, { precision: number; recall: number; f1: number; support: number }>;
  note?: string | null;
};

export type AuditItem = {
  id: string;
  label: string;
  status: "accepted" | "suspect" | "rejected";
  reasons: Reason[];
  z_own: number | null;
  nearest_label: string | null;
  created_at?: string;
  features?: number[];
};

export type AuditResponse = {
  dataset: Dataset;
  kind: "static" | "dynamic";
  /** "computing": ainda não há resultado; pergunte de novo. */
  state?: "ready" | "computing";
  /** Há um resultado mais novo sendo calculado. */
  refreshing?: boolean;
  computed_at: number | null;
  summary: Record<string, { total: number; accepted: number; suspect: number; rejected: number }>;
  total: number;
  offset: number;
  items: AuditItem[];
};

export const pct = (v: number | null | undefined) => (v == null ? "—" : `${(v * 100).toFixed(1)}%`);
