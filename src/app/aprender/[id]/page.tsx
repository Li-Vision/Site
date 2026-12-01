"use client";

import Link from "next/link";
import { use, useState } from "react";
import { Loading } from "@/components/Loading";
import { Button, ErrorBox } from "@/components/ui";
import { translateWithVLibras } from "@/components/VLibras";
import { LEVELS, type LearningGesture, setLearned, useLearned } from "@/lib/learning";
import { useApi } from "@/lib/use-api";

const STEPS: { key: keyof LearningGesture; label: string }[] = [
  { key: "svg_initial", label: "Início" },
  { key: "svg_movement", label: "Movimento" },
  { key: "svg_final", label: "Final" },
];

export default function GestoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error, loading, slow, reload } = useApi<{ item: LearningGesture }>(`learning/gestures/${encodeURIComponent(id)}`);
  const done = !!useLearned()[id];
  const [vlError, setVlError] = useState<string | null>(null);

  if (loading) return <div className="mx-auto max-w-5xl px-4 py-10"><Loading slow={slow} /></div>;
  if (error || !data) return <div className="mx-auto max-w-5xl px-4 py-10"><ErrorBox onRetry={reload}>{error ?? "Gesto não encontrado."}</ErrorBox></div>;

  const g = data.item;
  const level = LEVELS[g.level];
  const toggle = () => setLearned(g.id, !done);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Link href="/aprender" className="text-sm text-muted hover:text-fg">← Voltar aos módulos</Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold" style={{ color: level?.color }}>{level?.title} · {g.category}</p>
          <h1 className="mt-1 text-4xl font-bold">{g.name}</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => translateWithVLibras(g.name).catch((e) => setVlError(e.message))}>
            Ver no avatar
          </Button>
          <Button variant={done ? "ghost" : "primary"} onClick={toggle}>
            {done ? "✓ Aprendido" : "Marcar como aprendido"}
          </Button>
        </div>
      </div>
      {vlError && <div className="mt-4"><ErrorBox>{vlError}</ErrorBox></div>}

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {STEPS.map((s, i) => {
          const src = g[s.key] as string | null | undefined;
          return (
            <figure key={s.key} className="overflow-hidden rounded-xl border border-line bg-surface">
              <div className="aspect-square bg-bg-alt">
                {src ? (
                  // eslint-disable-next-line @next/next/no-img-element -- imagem do Storage
                  <img src={src} alt={`${g.name}: ${s.label.toLowerCase()} do gesto`} className="h-full w-full object-contain p-4" />
                ) : (
                  <span className="flex h-full items-center justify-center text-sm text-subtle">Sem imagem</span>
                )}
              </div>
              <figcaption className="flex items-center gap-2 p-3 text-sm">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-dim text-xs font-bold text-primary">{i + 1}</span>
                {s.label}
              </figcaption>
            </figure>
          );
        })}
      </div>

      <section className="mt-8 rounded-xl border border-line bg-surface p-6">
        <h2 className="font-semibold">Como fazer</h2>
        <p className="mt-2 whitespace-pre-line text-fg-alt">{g.description}</p>
      </section>
    </div>
  );
}
