"use client";

import { useState } from "react";
import type { Metrics } from "@/lib/admin-types";

/*
 * Matriz de confusão: linhas = sinal verdadeiro, colunas = o que o modelo
 * disse. Cada célula mostra a fração da LINHA (de todas as amostras de "A",
 * quantas viraram "B"), então dá para comparar sinais com quantidades
 * diferentes de amostras. Diagonal em ciano (acerto), fora dela em vermelho.
 */
export function ConfusionMatrix({ metrics }: { metrics: Metrics }) {
  const [hover, setHover] = useState<[number, number] | null>(null);
  const { labels, matrix } = metrics;
  const n = labels.length;
  const cell = n > 24 ? 22 : n > 14 ? 28 : 36;
  const rowTotals = matrix.map((r) => r.reduce((a, b) => a + b, 0) || 1);

  return (
    <div className="overflow-auto">
      <table className="border-separate border-spacing-0.5 text-[11px]" aria-label="Matriz de confusão">
        <thead>
          <tr>
            <th className="p-1 text-right align-bottom text-subtle">real ↓ / previsto →</th>
            {labels.map((l, j) => (
              <th key={l} scope="col" className={`p-1 font-semibold ${hover?.[1] === j ? "text-primary" : "text-muted"}`} style={{ width: cell }}>
                {l}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, i) => (
            <tr key={labels[i]}>
              <th scope="row" className={`pr-2 text-right font-semibold ${hover?.[0] === i ? "text-primary" : "text-muted"}`}>{labels[i]}</th>
              {row.map((v, j) => {
                const frac = v / rowTotals[i];
                const diag = i === j;
                const bg = v === 0
                  ? "rgba(255,255,255,0.03)"
                  : diag
                    ? `rgba(0,229,255,${0.15 + 0.75 * frac})`
                    : `rgba(255,68,68,${0.2 + 0.8 * frac})`;
                return (
                  <td key={j}
                    onMouseEnter={() => setHover([i, j])} onMouseLeave={() => setHover(null)}
                    title={`${labels[i]} → ${labels[j]}: ${v} de ${rowTotals[i]} (${(frac * 100).toFixed(0)}%)`}
                    className="text-center font-semibold"
                    style={{ width: cell, height: cell, background: bg, color: v === 0 ? "#444" : diag && frac > 0.6 ? "#000" : "#fff" }}>
                    {v || ""}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-subtle">
        {hover
          ? `${labels[hover[0]]} → ${labels[hover[1]]}: ${matrix[hover[0]][hover[1]]} de ${rowTotals[hover[0]]} amostras`
          : "Passe o mouse numa célula. Fora da diagonal = confusões do modelo."}
      </p>
    </div>
  );
}

/** Os pares mais confundidos (fora da diagonal), do pior para o melhor. */
export function topConfusions(metrics: Metrics, limit = 6) {
  const out: { real: string; predicted: string; count: number; frac: number }[] = [];
  metrics.matrix.forEach((row, i) => {
    const total = row.reduce((a, b) => a + b, 0) || 1;
    row.forEach((v, j) => {
      if (i !== j && v > 0) out.push({ real: metrics.labels[i], predicted: metrics.labels[j], count: v, frac: v / total });
    });
  });
  return out.sort((a, b) => b.frac - a.frac).slice(0, limit);
}
