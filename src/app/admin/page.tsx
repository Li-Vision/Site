"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Loading } from "@/components/Loading";
import { Badge, Card, ErrorBox, PageTitle } from "@/components/ui";
import { api } from "@/lib/api";
import { type Dataset, type DatasetStats, type ModelGroup, pct } from "@/lib/admin-types";
import { useApi } from "@/lib/use-api";

export default function AdminHome() {
  const datasets = useApi<{ datasets: Dataset[] }>("collect/datasets");
  const quarantine = useApi<{ items: unknown[] }>("collect/quarantine");
  const models = useApi<{ models: ModelGroup[] }>("train/models");
  const [stats, setStats] = useState<Record<string, DatasetStats>>({});

  useEffect(() => {
    for (const d of datasets.data?.datasets ?? []) {
      api<DatasetStats>(`collect/datasets/${d.id}/stats`)
        .then((s) => setStats((prev) => ({ ...prev, [d.id]: s })))
        .catch(() => {});
    }
  }, [datasets.data]);

  const totalSamples = Object.values(stats).reduce((a, s) => a + (s.total_samples || 0), 0);
  const pending = quarantine.data?.items.length ?? 0;

  return (
    <>
      <PageTitle title="Visão geral" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Datasets" value={datasets.data?.datasets.length} />
        <Stat label="Amostras" value={totalSamples ? totalSamples.toLocaleString("pt-BR") : undefined} />
        <Stat label="Na quarentena" value={quarantine.data ? pending : undefined} href="/admin/quarentena"
          tone={pending ? "text-warning" : undefined} hint={pending ? "aguardando revisão" : "nada pendente"} />
        <Stat label="Modelos" value={models.data?.models.length} href="/admin/modelos" />
      </div>
      {quarantine.error && <div className="mt-4"><ErrorBox onRetry={quarantine.reload}>Quarentena: {quarantine.error}</ErrorBox></div>}

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-semibold">Datasets</h2>
          {datasets.loading ? <Loading slow={datasets.slow} /> : datasets.error ? <ErrorBox onRetry={datasets.reload}>{datasets.error}</ErrorBox> : (
            <ul className="divide-y divide-line">
              {datasets.data?.datasets.map((d) => {
                const s = stats[d.id];
                return (
                  <li key={d.id}>
                    <Link href={`/admin/datasets/${d.id}`} className="flex items-center justify-between gap-4 py-3 hover:text-primary">
                      <span className="font-medium">{d.name}</span>
                      <span className="flex items-center gap-3 text-sm text-muted">
                        {s ? `${s.total_samples.toLocaleString("pt-BR")} amostras · ${Object.keys(s.stats).length} sinais` : "…"}
                        <Badge tone={d.type === "dynamic" ? "purple" : "cyan"}>{d.type === "dynamic" ? "dinâmico" : "estático"}</Badge>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 font-semibold">Modelos</h2>
          {models.loading ? <Loading slow={models.slow} /> : models.error ? <ErrorBox onRetry={models.reload}>{models.error}</ErrorBox> : (
            <ul className="divide-y divide-line">
              {models.data?.models.map((m) => (
                <li key={m.name}>
                  <Link href={`/admin/modelos/${encodeURIComponent(m.name)}`} className="flex items-center justify-between gap-4 py-3 hover:text-primary">
                    <span className="font-medium">{m.name}</span>
                    <span className="flex gap-4 text-sm text-muted">
                      <span>estático {pct(m.static_model?.accuracy)}</span>
                      <span>dinâmico {pct(m.dynamic_model?.accuracy)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

function Stat({ label, value, href, tone, hint }: { label: string; value?: number | string; href?: string; tone?: string; hint?: string }) {
  const body = (
    <Card className={href ? "transition hover:border-line-cyan" : ""}>
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-1 text-3xl font-bold ${tone ?? ""}`}>{value ?? "…"}</p>
      {hint && <p className="mt-1 text-xs text-subtle">{hint}</p>}
    </Card>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
