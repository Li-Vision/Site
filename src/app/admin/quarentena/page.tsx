"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HandSkeleton } from "@/components/HandSkeleton";
import { Loading } from "@/components/Loading";
import { Badge, Button, Empty, ErrorBox, PageTitle } from "@/components/ui";
import { api, json } from "@/lib/api";
import type { Dataset, DatasetStats, QuarantineItem } from "@/lib/admin-types";
import { useApi } from "@/lib/use-api";
import { AuditSuspects } from "./AuditSuspects";

/** Sinais sugeridos: o mais parecido no dataset e o palpite do modelo. */
function suggestions(item: QuarantineItem): string[] {
  const out: string[] = [];
  for (const s of [item.scores?.similarity?.nearest_label, item.scores?.model?.predicted]) {
    if (s && s !== item.label && !out.includes(s)) out.push(s);
  }
  return out;
}

export default function QuarentenaPage() {
  const list = useApi<{ items: QuarantineItem[] }>("collect/quarantine?with_features=true");
  const ds = useApi<{ datasets: Dataset[] }>("collect/datasets");

  // Itens já resolvidos nesta tela (aprovados/descartados): somem da lista
  // sem recarregar. A lista em si é derivada da resposta da API.
  const [resolved, setResolved] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  // Sinal escolhido por item; sem escolha = o rótulo gravado.
  const [targets, setTargets] = useState<Record<string, string>>({});
  const [labels, setLabels] = useState<Record<string, string[]>>({});
  const [examples, setExamples] = useState<Record<string, unknown>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const discardTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const items = useMemo(
    () => [...(list.data?.items ?? [])]
      .filter((i) => !resolved.has(i.id))
      .sort((a, b) => a.created_at.localeCompare(b.created_at)),
    [list.data, resolved],
  );

  const names = useMemo(() => Object.fromEntries((ds.data?.datasets ?? []).map((d) => [d.id, d.name])), [ds.data]);
  const visible = useMemo(() => (filter ? items.filter((i) => i.dataset_id === filter) : items), [items, filter]);
  const current = visible.find((i) => i.id === selectedId) ?? visible[0] ?? null;
  const perDataset = useMemo(() => {
    const c: Record<string, number> = {};
    for (const i of items) c[i.dataset_id] = (c[i.dataset_id] ?? 0) + 1;
    return Object.entries(c);
  }, [items]);

  const target = current ? targets[current.id] ?? current.label : "";
  const setTarget = (value: string) => current && setTargets((p) => ({ ...p, [current.id]: value }));
  const confirmDiscard = !!current && confirmId === current.id;

  // Sinais existentes no dataset do item (para os atalhos 1–9).
  const datasetId = current?.dataset_id;
  useEffect(() => {
    if (!datasetId || labels[datasetId]) return;
    let alive = true;
    api<DatasetStats>(`collect/datasets/${datasetId}/stats`)
      .then((s) => alive && setLabels((p) => ({ ...p, [datasetId]: Object.keys(s.stats ?? {}).sort() })))
      .catch(() => alive && setLabels((p) => ({ ...p, [datasetId]: [] })));
    return () => { alive = false; };
  }, [datasetId, labels]);

  // Exemplo típico do sinal de destino (com pequena espera enquanto digita).
  const exampleKey = current && target ? `${current.dataset_id}|${target.toUpperCase()}` : null;
  useEffect(() => {
    if (!current || !exampleKey || exampleKey in examples) return;
    const t = setTimeout(() => {
      api<{ features: unknown }>(`collect/datasets/${current.dataset_id}/labels/${encodeURIComponent(target.toUpperCase())}/example`)
        .then((r) => setExamples((p) => ({ ...p, [exampleKey]: r.features })))
        .catch(() => setExamples((p) => ({ ...p, [exampleKey]: null })));
    }, 250);
    return () => clearTimeout(t);
  }, [exampleKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const remove = useCallback((ids: string[]) => {
    // Mantém a posição: o item seguinte "sobe" para o lugar do removido.
    const idx = visible.findIndex((i) => i.id === current?.id);
    const stay = visible.filter((i) => !ids.includes(i.id));
    setResolved((p) => new Set([...p, ...ids]));
    setSelectedId(stay[Math.min(Math.max(idx, 0), stay.length - 1)]?.id ?? null);
    setChecked((p) => new Set([...p].filter((id) => !ids.includes(id))));
  }, [visible, current?.id]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const approve = (item: QuarantineItem, label: string) =>
    api(`collect/quarantine/${item.id}/approve`, { method: "POST", ...json({ label: label.trim().toUpperCase() || null }) });

  const approveCurrent = () => current && run(async () => {
    await approve(current, target || current.label);
    // O sinal pode ter ganho uma amostra: o exemplo típico pode mudar.
    setExamples({});
    remove([current.id]);
  });

  const discardCurrent = () => {
    if (!current) return;
    if (!confirmDiscard) {
      setConfirmId(current.id);
      if (discardTimer.current) clearTimeout(discardTimer.current);
      discardTimer.current = setTimeout(() => setConfirmId(null), 2500);
      return;
    }
    setConfirmId(null);
    run(async () => {
      await api(`collect/quarantine/${current.id}`, { method: "DELETE" });
      remove([current.id]);
    });
  };

  const batch = (mode: "suggested" | "recorded" | "discard") => {
    const chosen = items.filter((i) => checked.has(i.id));
    if (!chosen.length) return;
    const verb = mode === "discard" ? "Descartar" : "Aprovar";
    if (!window.confirm(`${verb} ${chosen.length} amostra(s)?`)) return;
    run(async () => {
      const done: string[] = [];
      try {
        for (const item of chosen) {
          if (mode === "discard") await api(`collect/quarantine/${item.id}`, { method: "DELETE" });
          else await approve(item, mode === "suggested" ? suggestions(item)[0] ?? item.label : item.label);
          done.push(item.id);
        }
      } finally {
        remove(done);
        setExamples({});
      }
    });
  };

  const current_labels = current ? labels[current.dataset_id] ?? [] : [];
  const sugg = current ? suggestions(current) : [];
  const chips = current ? [...new Set([...sugg, current.label, ...current_labels])] : [];

  // Atalhos de teclado (ignorados enquanto digita num campo).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || busy || !current) return;
      const idx = visible.findIndex((i) => i.id === current.id);
      const key = e.key.toLowerCase();
      if (key === "arrowdown" || key === "j") { e.preventDefault(); setSelectedId(visible[Math.min(idx + 1, visible.length - 1)]?.id ?? null); }
      else if (key === "arrowup" || key === "k") { e.preventDefault(); setSelectedId(visible[Math.max(idx - 1, 0)]?.id ?? null); }
      else if (key === "a") approveCurrent();
      else if (key === "d") discardCurrent();
      else if (key === "s" && sugg[0]) setTarget(sugg[0]);
      else if (/^[1-9]$/.test(key) && chips[Number(key) - 1]) setTarget(chips[Number(key) - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Só na primeira carga: recarregar depois não desmonta a tela inteira.
  if (list.loading && !list.data) return <Loading slow={list.slow} />;
  if (list.error) return <ErrorBox onRetry={list.reload}>{list.error}</ErrorBox>;

  const relabeled = current && target.trim().toUpperCase() !== current.label;

  return (
    <>
      <PageTitle title={`Quarentena (${items.length})`}>
        <Button variant="ghost" onClick={() => { setResolved(new Set()); list.reload(); }}>Atualizar</Button>
      </PageTitle>
      <p className="-mt-4 mb-6 text-sm text-muted">
        Amostras suspeitas ficam fora do treino até alguém decidir. Atalhos: <Kbd>↑</Kbd><Kbd>↓</Kbd> navegar ·{" "}
        <Kbd>1–9</Kbd> escolher sinal · <Kbd>S</Kbd> sugerido · <Kbd>A</Kbd> aprovar · <Kbd>D</Kbd><Kbd>D</Kbd> descartar
      </p>

      <AuditSuspects onMoved={() => { setResolved(new Set()); list.reload(); }} />

      {perDataset.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2">
          <Chip active={!filter} onClick={() => setFilter(null)}>Todos ({items.length})</Chip>
          {perDataset.map(([id, n]) => (
            <Chip key={id} active={filter === id} onClick={() => setFilter(id)}>{names[id] ?? "Dataset"} ({n})</Chip>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <Empty title="Nenhuma amostra aguardando revisão">
          Capturas novas suspeitas aparecem aqui sozinhas. As antigas, pelo botão “Revisar” acima.
        </Empty>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1fr_minmax(460px,520px)]">
          {/* Grade */}
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
              <label className="flex items-center gap-2 text-muted">
                <input type="checkbox" checked={checked.size > 0 && visible.every((i) => checked.has(i.id))}
                  onChange={(e) => setChecked(e.target.checked ? new Set(visible.map((i) => i.id)) : new Set())} />
                Selecionar todos
              </label>
              {checked.size > 0 && (
                <>
                  <span className="text-subtle">· {checked.size} selecionada(s)</span>
                  <Button variant="outline" disabled={busy} onClick={() => batch("suggested")}>Aprovar com o sinal sugerido</Button>
                  <Button variant="ghost" disabled={busy} onClick={() => batch("recorded")}>Aprovar como gravado</Button>
                  <Button variant="danger" disabled={busy} onClick={() => batch("discard")}>Descartar</Button>
                </>
              )}
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
              {visible.map((item) => {
                const isCurrent = item.id === current?.id;
                const s = suggestions(item)[0];
                return (
                  <div key={item.id}
                    className={`relative cursor-pointer rounded-xl border bg-surface p-2 transition ${isCurrent ? "border-primary ring-1 ring-primary" : "border-line hover:border-line-cyan"}`}
                    onClick={() => setSelectedId(item.id)}>
                    <input type="checkbox" className="absolute left-3 top-3 z-10" checked={checked.has(item.id)}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setChecked((prev) => { const n = new Set(prev); if (e.target.checked) n.add(item.id); else n.delete(item.id); return n; })}
                      aria-label={`Selecionar amostra ${item.label}`} />
                    <HandSkeleton features={item.features} size={134} autoplay={false} accent="#ffab00" />
                    <div className="mt-2 flex items-center justify-between gap-1">
                      <span className="font-bold">{item.label}</span>
                      {s && <span className="truncate text-xs text-warning">→ {s}?</span>}
                    </div>
                    <p className="truncate text-[11px] text-subtle">{names[item.dataset_id] ?? ""}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Painel de decisão */}
          {current && (
            <aside className="h-fit rounded-xl border border-line-cyan bg-surface p-5 xl:sticky xl:top-22">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-muted">Gravado como</p>
                  <p className="text-3xl font-bold">{current.label}</p>
                  <p className="mt-1 text-xs text-subtle">
                    {names[current.dataset_id]} · {current.kind === "dynamic" ? "dinâmico" : "estático"} · {new Date(current.created_at).toLocaleString("pt-BR")}
                  </p>
                </div>
                <Badge tone="orange">em revisão</Badge>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <figure>
                  <HandSkeleton features={current.features} size={220} accent="#ffab00" caption="Gravado" />
                  <figcaption className="mt-1 text-center text-sm text-muted">{current.label}</figcaption>
                </figure>
                <figure>
                  {exampleKey && !(exampleKey in examples) ? (
                    <div className="flex h-[220px] w-[220px] items-center justify-center rounded-lg bg-bg-alt text-sm text-subtle">Carregando…</div>
                  ) : (
                    <HandSkeleton features={exampleKey ? examples[exampleKey] : null} size={220} caption="Típico" />
                  )}
                  <figcaption className="mt-1 text-center text-sm text-muted">{target.toUpperCase() || "—"}</figcaption>
                </figure>
              </div>

              <h3 className="mt-5 text-sm font-semibold text-muted">Por que está aqui</h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {current.reasons.map((r, i) => (
                  <li key={i} className={r.severity === "info" ? "text-subtle" : "text-fg-alt"}>
                    {r.severity === "info" ? "ℹ" : "⚠"} {r.message}
                  </li>
                ))}
              </ul>

              <h3 className="mt-5 text-sm font-semibold text-muted">Sinal correto</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {chips.map((l, i) => (
                  <button key={l} onClick={() => setTarget(l)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${target.toUpperCase() === l ? "border-primary bg-primary-dim text-primary" : sugg.includes(l) ? "border-warning/60 text-warning" : "border-line text-muted hover:text-fg"}`}>
                    {i < 9 && <span className="mr-1 opacity-50">{i + 1}</span>}{l}{sugg.includes(l) && " ★"}
                  </button>
                ))}
              </div>
              <input value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Ou digite outro sinal"
                className="mt-3 w-full rounded-lg border border-line bg-bg-alt px-3 py-2 font-semibold uppercase text-primary outline-none focus:border-primary" />

              {error && <div className="mt-3"><ErrorBox>{error}</ErrorBox></div>}

              <div className="mt-5 grid grid-cols-[1fr_2fr] gap-2">
                <Button variant="danger" disabled={busy} onClick={discardCurrent}>
                  {confirmDiscard ? "Confirmar (D)" : "Descartar (D)"}
                </Button>
                <Button disabled={busy || !target.trim()} onClick={approveCurrent}>
                  {relabeled ? `Aprovar como ${target.trim().toUpperCase()} (A)` : "Aprovar (A)"}
                </Button>
              </div>
            </aside>
          )}
        </div>
      )}
    </>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="mx-0.5 rounded border border-line bg-surface-alt px-1.5 py-0.5 font-mono text-[11px] text-fg-alt">{children}</kbd>;
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={`rounded-full border px-3 py-1 text-sm ${active ? "border-primary bg-primary-dim text-primary" : "border-line text-muted hover:text-fg"}`}>
      {children}
    </button>
  );
}
