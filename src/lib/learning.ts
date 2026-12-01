"use client";

import { useMemo, useSyncExternalStore } from "react";

/* Módulo de aprendizado: tipos da API e progresso salvo no navegador (como o app faz no aparelho). */

export type Level = "iniciante" | "intermediario" | "avancado";

export type LearningGesture = {
  id: string;
  name: string;
  level: Level;
  category: string;
  module?: string | null;
  description: string;
  svg_initial?: string | null;
  svg_movement?: string | null;
  svg_final?: string | null;
  is_active?: boolean;
};

export const LEVELS: Record<Level, { title: string; subtitle: string; color: string }> = {
  iniciante: { title: "Iniciante", subtitle: "Alfabeto completo de A até Z", color: "#00e5ff" },
  intermediario: { title: "Intermediário", subtitle: "Cumprimentos e expressões do dia a dia", color: "#b388ff" },
  avancado: { title: "Avançado", subtitle: "Frases completas e contexto de uso", color: "#00d084" },
};

const KEY = "lv_learning_progress_v1";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb); // outra aba marcou um gesto
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

const read = () => localStorage.getItem(KEY) || "{}";

function parse(raw: string): Record<string, boolean> {
  try {
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

/**
 * Gestos marcados como aprendidos. `useSyncExternalStore` lê o localStorage
 * sem divergir da renderização do servidor (que não tem progresso nenhum).
 */
export function useLearned(): Record<string, boolean> {
  const raw = useSyncExternalStore(subscribe, read, () => "{}");
  return useMemo(() => parse(raw), [raw]);
}

export function setLearned(id: string, learned: boolean) {
  const map = parse(read());
  if (learned) map[id] = true;
  else delete map[id];
  localStorage.setItem(KEY, JSON.stringify(map));
  listeners.forEach((cb) => cb());
}
