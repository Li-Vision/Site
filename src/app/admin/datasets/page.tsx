"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Loading } from "@/components/Loading";
import { Badge, Card, Empty, ErrorBox, PageTitle } from "@/components/ui";
import { api } from "@/lib/api";
import type { Dataset, DatasetStats } from "@/lib/admin-types";
import { useApi } from "@/lib/use-api";

export default function DatasetsPage() {
  const { data, error, loading, slow, reload } = useApi<{ datasets: Dataset[] }>("collect/datasets");
  const [stats, setStats] = useState<Record<string, DatasetStats>>({});

  useEffect(() => {
    for (const d of data?.datasets ?? []) {
      api<DatasetStats>(`collect/datasets/${d.id}/stats`).then((s) => setStats((p) => ({ ...p, [d.id]: s }))).catch(() => {});
    }
  }, [data]);

  if (loading) return <Loading slow={slow} />;
  if (error) return <ErrorBox onRetry={reload}>{error}</ErrorBox>;
  const list = data?.datasets ?? [];

  return (
    <>
      <PageTitle title="Datasets" />
      <p className="-mt-4 mb-6 text-sm text-muted">
        Abra um dataset para ver cada amostra desenhada, com as mais fora do padrão primeiro, e descartar as ruins.
      </p>
      {list.length === 0 ? (
        <Empty title="Nenhum dataset ainda">Os datasets nascem na coleta pelo app.</Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {list.map((d) => {
            const s = stats[d.id];
            const top = s ? Object.entries(s.stats).sort((a, b) => b[1] - a[1]) : [];
            const max = top[0]?.[1] ?? 1;
            return (
              <Link key={d.id} href={`/admin/datasets/${d.id}`}>
                <Card className="h-full transition hover:border-line-cyan">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-semibold">{d.name}</h2>
                    <Badge tone={d.type === "dynamic" ? "purple" : "cyan"}>{d.type === "dynamic" ? "dinâmico" : "estático"}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {s ? `${s.total_samples.toLocaleString("pt-BR")} amostras · ${top.length} sinais` : "carregando…"}
                    {d.feature_schema && <span className="text-subtle"> · {d.feature_schema}</span>}
                  </p>
                  {/* distribuição por sinal: mostra desbalanceamento de cara */}
                  <div className="mt-4 space-y-1">
                    {top.slice(0, 8).map(([label, n]) => (
                      <div key={label} className="flex items-center gap-2 text-xs">
                        <span className="w-14 truncate text-fg-alt">{label}</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-bg-alt">
                          <div className="h-full rounded-full bg-primary/70" style={{ width: `${(n / max) * 100}%` }} />
                        </div>
                        <span className="w-12 text-right text-subtle">{n}</span>
                      </div>
                    ))}
                    {top.length > 8 && <p className="pt-1 text-xs text-subtle">+ {top.length - 8} sinais</p>}
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
