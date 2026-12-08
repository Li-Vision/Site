"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { HandSkeleton } from "@/components/HandSkeleton";
import { Loading } from "@/components/Loading";
import { Badge, Button, Empty, ErrorBox, PageTitle, Spinner } from "@/components/ui";
import { api, json } from "@/lib/api";
import type { AuditItem, AuditResponse } from "@/lib/admin-types";

const PAGE = 60;
const STATUS = [
  { key: "problems", label: "Com problema" },
  { key: "rejected", label: "Rejeitadas" },
  { key: "suspect", label: "Suspeitas" },
  { key: "accepted", label: "Aceitas" },
  { key: "all", label: "Todas" },
] as const;
type StatusKey = (typeof STATUS)[number]["key"];

const tone = { rejected: "red", suspect: "orange", accepted: "green" } as const;
const word = { rejected: "rejeitada", suspect: "suspeita", accepted: "ok" } as const;

export default function DatasetExplorer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [label, setLabel] = useState<string | null>(null);
  const [status, setStatus] = useState<StatusKey>("problems");
  const [nonce, setNonce] = useState(0);
  // Primeira página da combinação sinal + filtro; "carregar mais" acrescenta.
  const key = `${label ?? ""}|${status}|${nonce}`;
  const [page, setPage] = useState<{ key: string | null; res: AuditResponse | null; items: AuditItem[] }>({ key: null, res: null, items: [] });
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (offset: number) => {
    const q = new URLSearchParams({ limit: String(PAGE), offset: String(offset), status });
    if (label) q.set("label", label);
    const r = await api<AuditResponse>(`collect/datasets/${id}/audit?${q}`);
    return { r, page: r.items };
  }, [id, label, status]);

  useEffect(() => {
    let alive = true;
    load(0)
      .then(({ r, page: first }) => {
        if (!alive) return;
        setPage({ key, res: r, items: first });
        setChecked(new Set());
        setError(null);
      })
      .catch((e) => alive && (setPage((p) => ({ ...p, key })), setError(e instanceof Error ? e.message : String(e))));
    return () => { alive = false; };
  }, [key, load]);

  // A auditoria roda em segundo plano no servidor: pergunta até ficar pronta.
  const computing = page.res?.state === "computing";
  const refreshing = !computing && !!page.res?.refreshing;
  useEffect(() => {
    if (!computing && !refreshing) return;
    let alive = true;
    const timer = setTimeout(() => {
      load(0)
        .then(({ r, page: first }) => {
          if (!alive) return;
          // Numa atualização de fundo, só troca a lista se o resultado mudou
          // (senão apagaria o que "Carregar mais" já trouxe).
          setPage((p) => (computing || p.res?.computed_at !== r.computed_at
            ? { key, res: r, items: first }
            : { ...p, res: r }));
        })
        .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)));
    }, 4000);
    return () => { alive = false; clearTimeout(timer); };
  }, [computing, refreshing, page.res, key, load]);

  const loading = page.key !== key;
  const res = page.res;
  const items = page.items;
  const setItems = (fn: (p: AuditItem[]) => AuditItem[]) => setPage((p) => ({ ...p, items: fn(p.items) }));
  const reload = () => setNonce((n) => n + 1);

  const loadMore = async () => {
    setMore(true);
    try {
      const { r, page: next } = await load(items.length);
      setPage((p) => ({ ...p, res: r, items: [...p.items, ...next] }));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setMore(false);
    }
  };

  const del = async (ids: string[]) => {
    if (!ids.length || !window.confirm(`Apagar ${ids.length} amostra(s) do dataset? Não dá para desfazer.`)) return;
    setBusy(true);
    setError(null);
    const done: string[] = [];
    try {
      for (const sid of ids) {
        await api(`collect/samples/${sid}`, { method: "DELETE" });
        done.push(sid);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setItems((p) => p.filter((i) => !done.includes(i.id)));
      setChecked(new Set());
      setBusy(false);
    }
  };

  const renameLabel = async (old: string) => {
    const name = window.prompt(`Novo nome para o sinal "${old}":`, old)?.trim().toUpperCase();
    if (!name || name === old) return;
    try {
      await api(`collect/datasets/${id}/labels/${encodeURIComponent(old)}`, { method: "PUT", ...json({ new_label: name }) });
      setLabel(label === old ? name : label);
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  if (loading && !res) return <Loading slow />;
  if (error && !res) return <ErrorBox onRetry={reload}>{error}</ErrorBox>;
  if (!res) return null;
  if (res.state === "computing") {
    return (
      <>
        <Link href="/admin/datasets" className="text-sm text-muted hover:text-fg">← Datasets</Link>
        <PageTitle title={res.dataset.name} />
        <Spinner label="Analisando as amostras pela primeira vez. Pode levar alguns minutos; depois fica guardado." />
        {error && <div className="mt-4"><ErrorBox onRetry={reload}>{error}</ErrorBox></div>}
      </>
    );
  }

  const summary = Object.entries(res.summary);
  const totals = summary.reduce((a, [, s]) => ({ total: a.total + s.total, suspect: a.suspect + s.suspect, rejected: a.rejected + s.rejected }), { total: 0, suspect: 0, rejected: 0 });
  const hasMore = items.length < res.total;

  return (
    <>
      <Link href="/admin/datasets" className="text-sm text-muted hover:text-fg">← Datasets</Link>
      <PageTitle title={res.dataset.name}>
        <span className="text-sm text-subtle">
          auditado em {new Date((res.computed_at ?? 0) * 1000).toLocaleString("pt-BR")}{res.refreshing && " (atualizando…)"} · {totals.total.toLocaleString("pt-BR")} amostras ·{" "}
          <span className="text-error">{totals.rejected} rejeitadas</span> · <span className="text-warning">{totals.suspect} suspeitas</span>
        </span>
      </PageTitle>

      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        {/* Sinais */}
        <aside className="h-fit space-y-1 lg:sticky lg:top-22">
          <button onClick={() => setLabel(null)}
            className={`flex w-full justify-between rounded-lg px-3 py-2 text-sm ${!label ? "bg-primary-dim text-primary" : "text-muted hover:bg-surface"}`}>
            <span>Todos os sinais</span><span>{totals.total}</span>
          </button>
          {summary.map(([l, s]) => (
            <div key={l} className={`group flex items-center rounded-lg ${label === l ? "bg-primary-dim" : "hover:bg-surface"}`}>
              <button onClick={() => setLabel(l)} className={`flex flex-1 items-center justify-between px-3 py-2 text-sm ${label === l ? "text-primary" : "text-fg-alt"}`}>
                <span className="font-semibold">{l}</span>
                <span className="flex gap-2 text-xs">
                  {s.rejected > 0 && <span className="text-error">{s.rejected}</span>}
                  {s.suspect > 0 && <span className="text-warning">{s.suspect}</span>}
                  <span className="text-subtle">{s.total}</span>
                </span>
              </button>
              <button onClick={() => renameLabel(l)} className="px-2 text-xs text-subtle opacity-0 hover:text-primary group-hover:opacity-100" title="Renomear sinal">✎</button>
            </div>
          ))}
        </aside>

        {/* Amostras */}
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {STATUS.map((s) => (
              <button key={s.key} onClick={() => setStatus(s.key)}
                className={`rounded-full border px-3 py-1 text-sm ${status === s.key ? "border-primary bg-primary-dim text-primary" : "border-line text-muted hover:text-fg"}`}>
                {s.label}
              </button>
            ))}
            {checked.size > 0 && (
              <Button variant="danger" className="ml-auto" disabled={busy} onClick={() => del([...checked])}>
                Apagar {checked.size} selecionada(s)
              </Button>
            )}
          </div>
          {error && <div className="mb-4"><ErrorBox>{error}</ErrorBox></div>}

          {loading ? <Loading /> : items.length === 0 ? (
            <Empty title={status === "problems" ? "Nenhuma amostra com problema aqui 🎉" : "Nada para mostrar"} />
          ) : (
            <>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3">
                {items.map((it) => (
                  <div key={it.id} className={`group relative rounded-xl border bg-surface p-2 ${checked.has(it.id) ? "border-danger" : "border-line"}`}>
                    <input type="checkbox" className="absolute left-3 top-3 z-10" checked={checked.has(it.id)}
                      onChange={(e) => setChecked((p) => { const n = new Set(p); if (e.target.checked) n.add(it.id); else n.delete(it.id); return n; })}
                      aria-label={`Selecionar amostra ${it.label}`} />
                    <HandSkeleton features={it.features} size={144} autoplay={false}
                      accent={it.status === "rejected" ? "#ff4444" : it.status === "suspect" ? "#ffab00" : "#00e5ff"} />
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-bold">{it.label}</span>
                      <Badge tone={tone[it.status]}>{word[it.status]}</Badge>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] text-subtle" title={it.reasons.map((r) => r.message).join("\n")}>
                      {it.reasons.find((r) => r.severity !== "info")?.message ?? (it.z_own != null ? `distância ao padrão: z=${it.z_own.toFixed(1)}` : "")}
                    </p>
                    <button onClick={() => del([it.id])} disabled={busy}
                      className="absolute right-3 top-3 rounded bg-black/60 px-1.5 text-xs text-error opacity-0 transition group-hover:opacity-100"
                      title="Apagar amostra">✕</button>
                  </div>
                ))}
              </div>
              {hasMore && (
                <div className="mt-6 text-center">
                  <Button variant="ghost" disabled={more} onClick={loadMore}>{more ? "Carregando…" : "Carregar mais"}</Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
