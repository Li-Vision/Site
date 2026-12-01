"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Loading } from "@/components/Loading";
import { Badge, Button, Card, ErrorBox, Field, PageTitle } from "@/components/ui";
import { api, json } from "@/lib/api";
import { type Dataset, type ModelGroup, pct } from "@/lib/admin-types";
import { useApi } from "@/lib/use-api";

type Job = {
  job_id: string; type: string; status: string; accuracy: number | null; error: string | null;
  progress: number; current_epoch: number; total_epochs: number; stage: string;
};
type Status = { status: string; jobs: Job[]; progress: number };

const STAGES: Record<string, string> = {
  loading_data: "carregando amostras", preparing_model: "preparando", training: "treinando", evaluating: "avaliando",
};

export default function TreinoPage() {
  const datasets = useApi<{ datasets: Dataset[] }>("collect/datasets");
  const models = useApi<{ models: ModelGroup[] }>("train/models");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [name, setName] = useState("");
  const [running, setRunning] = useState<string | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);
  const poll = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (poll.current) clearInterval(poll.current); }, []);

  const watch = (model: string) => {
    setRunning(model);
    if (poll.current) clearInterval(poll.current);
    const tick = async () => {
      try {
        const s = await api<Status>(`train/status/by-model/${encodeURIComponent(model)}`);
        setStatus(s);
        if (s.status === "completed" || s.status === "failed") {
          if (poll.current) clearInterval(poll.current);
          poll.current = null;
          models.reload();
        }
      } catch {
        // falha transitória: a próxima volta tenta de novo
      }
    };
    tick();
    poll.current = setInterval(tick, 3000);
  };

  const start = async () => {
    const model = name.trim().toUpperCase();
    if (!model || selected.size === 0) return;
    setError(null);
    setStatus(null);
    try {
      await api("train/start", { method: "POST", ...json({ dataset_ids: [...selected], model_name: model }) });
      watch(model);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const done = status?.status === "completed" || status?.status === "failed";
  const list = datasets.data?.datasets ?? [];
  const existing = models.data?.models.map((m) => m.name) ?? [];

  return (
    <>
      <PageTitle title="Treinar modelo" />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="space-y-6">
          <div>
            <h2 className="mb-3 font-semibold">1. Datasets</h2>
            {datasets.loading ? <Loading slow={datasets.slow} /> : datasets.error ? <ErrorBox onRetry={datasets.reload}>{datasets.error}</ErrorBox> : (
              <div className="space-y-2">
                {list.map((d) => (
                  <label key={d.id} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${selected.has(d.id) ? "border-primary bg-primary-dim" : "border-line"}`}>
                    <input type="checkbox" checked={selected.has(d.id)}
                      onChange={(e) => setSelected((p) => { const n = new Set(p); if (e.target.checked) n.add(d.id); else n.delete(d.id); return n; })} />
                    <span className="flex-1 font-medium">{d.name}</span>
                    <Badge tone={d.type === "dynamic" ? "purple" : "cyan"}>{d.type === "dynamic" ? "dinâmico" : "estático"}</Badge>
                  </label>
                ))}
                <p className="text-xs text-subtle">
                  Estáticos treinam a parte de letras e dinâmicos a de gestos. Não misture &quot;só mãos&quot; com holístico na mesma parte.
                </p>
              </div>
            )}
          </div>

          <div>
            <h2 className="mb-3 font-semibold">2. Nome do modelo</h2>
            <Field label="Novo ou existente (retreina)" value={name} onChange={(e) => setName(e.target.value.toUpperCase())}
              placeholder="ex.: LIBRAS-HOLISTICO" list="modelos-existentes" />
            <datalist id="modelos-existentes">{existing.map((n) => <option key={n} value={n} />)}</datalist>
            {existing.includes(name.trim()) && <p className="mt-2 text-xs text-warning">Já existe: o treino substitui a versão atual deste modelo.</p>}
          </div>

          {error && <ErrorBox>{error}</ErrorBox>}
          <Button className="w-full py-3" disabled={!name.trim() || selected.size === 0 || (!!running && !done)} onClick={start}>
            Iniciar treino
          </Button>
          <p className="text-xs text-subtle">
            O treino roda no servidor e pode levar alguns minutos (o dinâmico, mais). Pode sair desta tela: o progresso continua.
          </p>
        </Card>

        <Card>
          <h2 className="mb-4 font-semibold">Progresso</h2>
          {!running ? (
            <div className="space-y-3 text-sm text-muted">
              <p>Nenhum treino iniciado nesta sessão.</p>
              {existing.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  Acompanhar um modelo:
                  {existing.map((n) => (
                    <button key={n} onClick={() => watch(n)} className="rounded-full border border-line px-2.5 py-1 text-xs hover:border-line-cyan">{n}</button>
                  ))}
                </div>
              )}
            </div>
          ) : !status ? <Loading /> : (
            <div className="space-y-4">
              <p className="text-sm">
                <span className="font-semibold">{running}</span> ·{" "}
                <Badge tone={status.status === "completed" ? "green" : status.status === "failed" ? "red" : "cyan"}>
                  {status.status === "completed" ? "concluído" : status.status === "failed" ? "falhou" : status.status === "pending" ? "na fila" : "treinando"}
                </Badge>
              </p>
              {status.jobs.map((j) => (
                <div key={j.job_id} className="rounded-lg bg-bg-alt p-4">
                  <div className="flex justify-between text-sm">
                    <span>{j.type === "static" ? "Estático" : "Dinâmico"} · {STAGES[j.stage] ?? j.stage ?? j.status}</span>
                    <span className="text-muted">
                      {j.status === "completed" ? `acurácia ${pct(j.accuracy)}` : j.total_epochs ? `época ${j.current_epoch}/${j.total_epochs}` : `${j.progress ?? 0}%`}
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-alt">
                    <div className={`h-full rounded-full transition-all ${j.status === "failed" ? "bg-danger" : "bg-primary"}`}
                      style={{ width: `${j.status === "completed" ? 100 : j.progress ?? 0}%` }} />
                  </div>
                  {j.error && <p className="mt-2 text-xs text-error">{j.error}</p>}
                </div>
              ))}
              {status.status === "completed" && (
                <Link href={`/admin/modelos/${encodeURIComponent(running)}`} className="inline-block text-sm text-primary hover:underline">
                  Ver métricas e ativar →
                </Link>
              )}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
