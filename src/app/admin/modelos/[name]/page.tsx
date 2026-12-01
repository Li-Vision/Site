"use client";

import Link from "next/link";
import { use } from "react";
import { ConfusionMatrix, topConfusions } from "@/components/ConfusionMatrix";
import { Loading } from "@/components/Loading";
import { Badge, Card, ErrorBox, PageTitle } from "@/components/ui";
import { type Metrics, pct } from "@/lib/admin-types";
import { useApi } from "@/lib/use-api";

type Part = {
  accuracy: number | null;
  report: string | null;
  total_samples_trained: number | null;
  updated_at: string | null;
  metrics: Metrics | null;
};

export default function ModelDetail({ params }: { params: Promise<{ name: string }> }) {
  const { name } = use(params);
  const decoded = decodeURIComponent(name);
  const { data, error, loading, slow, reload } = useApi<{ parts: Record<string, Part> }>(
    `train/models/${encodeURIComponent(decoded)}/metrics`,
  );

  if (loading) return <Loading slow={slow} />;
  if (error || !data) return <ErrorBox onRetry={reload}>{error ?? "Modelo não encontrado."}</ErrorBox>;

  const order = ["static", "dynamic"].filter((t) => data.parts[t]);
  return (
    <>
      <Link href="/admin/modelos" className="text-sm text-muted hover:text-fg">← Modelos</Link>
      <PageTitle title={decoded} />
      <div className="space-y-6">
        {order.map((type) => (
          <PartView key={type} type={type} part={data.parts[type]} />
        ))}
      </div>
    </>
  );
}

function PartView({ type, part }: { type: string; part: Part }) {
  const m = part.metrics;
  const title = type === "static" ? "Estático (letras)" : "Dinâmico (gestos)";
  const worst = m ? Object.entries(m.per_class).sort((a, b) => a[1].recall - b[1].recall).slice(0, 5) : [];
  const confusions = m ? topConfusions(m) : [];

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <div className="flex items-center gap-3 text-sm text-muted">
          <span>{(part.total_samples_trained ?? 0).toLocaleString("pt-BR")} amostras</span>
          {part.updated_at && <span>treinado em {new Date(part.updated_at).toLocaleString("pt-BR")}</span>}
          <Badge tone={part.accuracy == null ? "gray" : part.accuracy >= 0.9 ? "green" : part.accuracy >= 0.75 ? "orange" : "red"}>
            acurácia {pct(part.accuracy)}
          </Badge>
        </div>
      </div>

      {m ? (
        <>
          {!m.evaluated && (
            <p className="mt-4 rounded-lg bg-warning/15 p-3 text-sm text-warning">
              Sem amostras separadas para teste: a matriz foi medida nos próprios dados de treino e mede memorização, não acerto real.
            </p>
          )}
          <div className="mt-6 grid gap-8 2xl:grid-cols-[1fr_320px]">
            <ConfusionMatrix metrics={m} />
            <div className="space-y-6">
              <div>
                <h3 className="mb-2 text-sm font-semibold text-muted">Sinais que mais erra</h3>
                <ul className="space-y-1.5 text-sm">
                  {worst.map(([label, c]) => (
                    <li key={label} className="flex items-center gap-2">
                      <span className="w-12 font-semibold">{label}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-bg-alt">
                        <div className="h-full rounded-full" style={{ width: `${c.recall * 100}%`, background: c.recall >= 0.9 ? "#4caf50" : c.recall >= 0.75 ? "#ffab00" : "#ff4444" }} />
                      </div>
                      <span className="w-12 text-right text-xs text-subtle">{pct(c.recall)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="mb-2 text-sm font-semibold text-muted">Confusões mais comuns</h3>
                {confusions.length === 0 ? <p className="text-sm text-subtle">Nenhuma confusão no teste.</p> : (
                  <ul className="space-y-1 text-sm">
                    {confusions.map((c) => (
                      <li key={`${c.real}-${c.predicted}`}>
                        <span className="font-semibold">{c.real}</span> lido como <span className="font-semibold text-error">{c.predicted}</span>
                        <span className="text-subtle"> · {c.count}× ({(c.frac * 100).toFixed(0)}%)</span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-3 text-xs text-subtle">
                  Dica: confusão alta entre dois sinais costuma ser amostra com rótulo trocado — confira no explorador do dataset.
                </p>
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          <p className="mt-4 text-sm text-muted">
            Este modelo foi treinado antes das métricas estruturadas. Retreine para ver a matriz de confusão; abaixo, o relatório do treino.
          </p>
          {part.report && (
            <pre className="mt-3 max-h-96 overflow-auto rounded-lg bg-bg-alt p-4 font-mono text-xs text-fg-alt">{part.report}</pre>
          )}
        </>
      )}
    </Card>
  );
}
