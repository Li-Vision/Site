"use client";

import { useEffect, useState } from "react";
import { Loading } from "@/components/Loading";
import { Empty, ErrorBox } from "@/components/ui";
import { levelFor } from "@/lib/levels";
import { useApi } from "@/lib/use-api";

type Row = { user_id: string; name: string; samples: number };
const MEDALS = ["#ffd700", "#c0c0c0", "#cd7f32"];

export default function RankingPage() {
  const { data, error, loading, slow, reload } = useApi<{ ranking: Row[] }>("collect/ranking");
  const [me, setMe] = useState<string | null>(null);
  useEffect(() => {
    fetch("/api/auth/session").then((r) => r.json()).then((d) => setMe(d.user?.id ?? null)).catch(() => {});
  }, []);

  const rows = data?.ranking ?? [];
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">Ranking de contribuidores</h1>
      <p className="mt-2 text-muted">Quem mais gravou sinais pelo app para treinar o Li-Vision.</p>
      <div className="mt-8">
        {loading ? (
          <Loading slow={slow} />
        ) : error ? (
          <ErrorBox onRetry={reload}>{error}</ErrorBox>
        ) : rows.length === 0 ? (
          <Empty title="Ninguém no ranking ainda">Grave sinais pelo app para aparecer aqui.</Empty>
        ) : (
          <ol className="space-y-2">
            {rows.map((r, i) => {
              const lv = levelFor(r.samples);
              return (
                <li key={r.user_id}
                  className={`flex items-center gap-4 rounded-xl border bg-surface p-4 ${r.user_id === me ? "border-primary" : "border-line"}`}>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                    style={{ background: MEDALS[i] ?? "#262a31", color: i < 3 ? "#000" : "#a0aab5" }}>
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{r.name}{r.user_id === me && <span className="ml-2 text-xs text-primary">você</span>}</p>
                    <p className="text-xs" style={{ color: lv.color }}>{lv.title}</p>
                  </div>
                  <span className="text-right">
                    <span className="block font-bold text-primary">{r.samples.toLocaleString("pt-BR")}</span>
                    <span className="text-xs text-subtle">amostras</span>
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
