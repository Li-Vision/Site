"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Loading } from "@/components/Loading";
import { Empty, ErrorBox } from "@/components/ui";
import { LEVELS, type Level, type LearningGesture, useLearned } from "@/lib/learning";
import { useApi } from "@/lib/use-api";

export default function AprenderPage() {
  const { data, error, loading, slow, reload } = useApi<{ items: LearningGesture[] }>("learning/gestures");
  const learned = useLearned();
  const [level, setLevel] = useState<Level | "todos">("todos");

  const items = useMemo(() => data?.items ?? [], [data]);
  const visible = level === "todos" ? items : items.filter((g) => g.level === level);
  const byCategory = useMemo(() => {
    const groups = new Map<string, LearningGesture[]>();
    for (const g of visible) groups.set(g.category || "Outros", [...(groups.get(g.category || "Outros") ?? []), g]);
    return [...groups.entries()];
  }, [visible]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold">Aprender Libras</h1>
      <p className="mt-2 text-muted">Escolha um nível e veja cada gesto do início ao fim. Seu progresso fica salvo neste navegador.</p>

      {/* Progresso por nível */}
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {(Object.keys(LEVELS) as Level[]).map((lv) => {
          const all = items.filter((g) => g.level === lv);
          const done = all.filter((g) => learned[g.id]).length;
          const pct = all.length ? Math.round((done / all.length) * 100) : 0;
          const meta = LEVELS[lv];
          const active = level === lv;
          return (
            <button
              key={lv}
              onClick={() => setLevel(active ? "todos" : lv)}
              className={`rounded-xl border p-5 text-left transition ${active ? "bg-surface-alt" : "border-line bg-surface hover:border-line-cyan"}`}
              style={active ? { borderColor: meta.color } : undefined}
              aria-pressed={active}
            >
              <p className="font-semibold" style={{ color: meta.color }}>{meta.title}</p>
              <p className="mt-1 text-sm text-muted">{meta.subtitle}</p>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-bg-alt">
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: meta.color }} />
              </div>
              <p className="mt-2 text-xs text-subtle">{done} de {all.length} gestos · {pct}%</p>
            </button>
          );
        })}
      </div>

      <div className="mt-10">
        {loading ? (
          <Loading slow={slow} />
        ) : error ? (
          <ErrorBox onRetry={reload}>{error}</ErrorBox>
        ) : visible.length === 0 ? (
          <Empty title="Nenhum gesto aqui ainda">Os módulos são cadastrados pela equipe no painel.</Empty>
        ) : (
          byCategory.map(([category, gestures]) => (
            <section key={category} className="mb-10">
              <h2 className="mb-4 text-lg font-semibold text-fg-alt">{category}</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {gestures.map((g) => (
                  <Link key={g.id} href={`/aprender/${g.id}`}
                    className="group overflow-hidden rounded-xl border border-line bg-surface transition hover:border-line-cyan">
                    <div className="relative aspect-square bg-bg-alt">
                      {g.svg_final || g.svg_initial ? (
                        // eslint-disable-next-line @next/next/no-img-element -- imagens do Storage, tamanhos variados
                        <img src={(g.svg_final || g.svg_initial)!} alt="" className="h-full w-full object-contain p-3" loading="lazy" />
                      ) : (
                        <span className="flex h-full items-center justify-center text-4xl font-bold text-primary">{g.name.slice(0, 2)}</span>
                      )}
                      {learned[g.id] && (
                        <span className="absolute right-2 top-2 rounded-full bg-success px-2 py-0.5 text-[10px] font-bold text-black">APRENDIDO</span>
                      )}
                    </div>
                    <div className="p-3">
                      <p className="font-semibold group-hover:text-primary">{g.name}</p>
                      <p className="text-xs" style={{ color: LEVELS[g.level]?.color }}>{LEVELS[g.level]?.title}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
