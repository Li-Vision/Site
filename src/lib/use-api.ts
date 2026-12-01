"use client";

import { type SetStateAction, useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";

type Result<T> = { key: string | null; data: T | null; error: string | null };

/**
 * Carrega `path` pela API e expõe { data, error, loading, slow, reload, setData }.
 *
 * `loading` é derivado (a chave pedida ainda não é a recebida) em vez de
 * ligado dentro do efeito: o estado só muda quando a resposta chega.
 * `slow` fica true se passar de 4 s — no plano grátis do Render a API dorme e
 * leva ~50 s para acordar; a tela avisa em vez de parecer travada.
 */
export function useApi<T>(path: string | null) {
  const [nonce, setNonce] = useState(0);
  const [result, setResult] = useState<Result<T>>({ key: null, data: null, error: null });
  const [slow, setSlow] = useState(false);
  const key = path ? `${path}#${nonce}` : null;

  useEffect(() => {
    if (!path || !key) return;
    let alive = true;
    const timer = setTimeout(() => alive && setSlow(true), 4000);
    api<T>(path)
      .then((data) => alive && setResult({ key, data, error: null }))
      .catch((e) => alive && setResult({ key, data: null, error: e instanceof Error ? e.message : String(e) }))
      .finally(() => {
        clearTimeout(timer);
        if (alive) setSlow(false);
      });
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [path, key]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  const setData = useCallback((next: SetStateAction<T | null>) => {
    setResult((r) => ({ ...r, data: typeof next === "function" ? (next as (p: T | null) => T | null)(r.data) : next }));
  }, []);

  const loading = !!key && result.key !== key;
  return { data: result.data, error: loading ? null : result.error, loading, slow, reload, setData };
}
