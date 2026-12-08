"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Card, ErrorBox, Spinner } from "@/components/ui";
import { api, json } from "@/lib/api";
import { useApi } from "@/lib/use-api";

/** Amostras trazidas por clique: a grade desenha todas de uma vez. */
const BATCH = 100;

type Row = {
  dataset_id: string;
  name: string;
  state: "ready" | "computing" | "error";
  refreshing: boolean;
  pending: number | null;
};

/**
 * Amostras antigas, já dentro do treino, que a auditoria aponta como suspeitas.
 * A quarentena só recebe sozinha as capturas novas; estas vêm por escolha do admin.
 */
export function AuditSuspects({ onMoved }: { onMoved: () => void }) {
  const summary = useApi<{ datasets: Row[] }>("collect/audit-summary");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [moving, setMoving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Enquanto algum dataset está sendo calculado, pergunta de novo.
  const list = rows ?? summary.data?.datasets ?? [];
  const working = list.some((d) => d.state === "computing" || d.refreshing);
  useEffect(() => {
    if (!working) return;
    const timer = setInterval(() => {
      api<{ datasets: Row[] }>("collect/audit-summary")
        .then((r) => setRows(r.datasets))
        .catch(() => {}); // falha passageira: a próxima volta tenta de novo
    }, 5000);
    return () => clearInterval(timer);
  }, [working]);

  const bring = async (row: Row) => {
    const n = Math.min(BATCH, row.pending ?? 0);
    if (!window.confirm(`Trazer ${n} amostra(s) de ${row.name} para revisão?\n\nElas saem do treino até serem aprovadas.`)) return;
    setMoving(row.dataset_id);
    setError(null);
    try {
      await api(`collect/datasets/${row.dataset_id}/quarantine-suspects`, { method: "POST", ...json({ limit: BATCH }) });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      // Mesmo com erro parte pode ter sido movida.
      onMoved();
      await api<{ datasets: Row[] }>("collect/audit-summary").then((r) => setRows(r.datasets)).catch(() => {});
      setMoving(null);
    }
  };

  return (
    <Card className="mb-6">
      <h2 className="font-semibold">Suspeitas já gravadas nos datasets</h2>
      <p className="mt-1 text-sm text-muted">
        Foram coletadas antes de serem checadas e continuam no treino. Traga para revisão em lotes de {BATCH}.
      </p>

      {summary.loading && !rows ? (
        <div className="mt-4"><Spinner label={summary.slow ? "O servidor está acordando…" : undefined} /></div>
      ) : summary.error && !rows ? (
        <div className="mt-4"><ErrorBox onRetry={summary.reload}>{summary.error}</ErrorBox></div>
      ) : (
        <ul className="mt-4 divide-y divide-line">
          {list.map((d) => (
            <li key={d.dataset_id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
              <Link href={`/admin/datasets/${d.dataset_id}`} className="font-semibold hover:text-primary">{d.name}</Link>
              <span className="flex items-center gap-3">
                {d.state === "computing" ? (
                  <Spinner label="Auditando… pode levar alguns minutos" />
                ) : d.state === "error" ? (
                  <span className="text-error">A auditoria falhou. Tente de novo em um minuto.</span>
                ) : (
                  <>
                    <span className={d.pending ? "text-warning" : "text-subtle"}>
                      {d.pending ? `${d.pending} suspeita(s)` : "nada a revisar"}
                      {d.refreshing && " · atualizando"}
                    </span>
                    {!!d.pending && (
                      <Button variant="outline" disabled={!!moving} onClick={() => bring(d)}>
                        {moving === d.dataset_id ? "Trazendo…" : `Revisar ${Math.min(BATCH, d.pending)}`}
                      </Button>
                    )}
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      {error && <div className="mt-3"><ErrorBox>{error}</ErrorBox></div>}
    </Card>
  );
}
