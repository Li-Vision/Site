"use client";

/*
 * Cliente das telas: tudo passa por /api/backend (proxy no servidor do Next),
 * que anexa o token. Aqui só tratamos erros de um jeito único.
 */

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function messageFrom(data: unknown, status: number): string {
  const d = data as { detail?: unknown; error?: unknown } | null;
  const raw = d?.detail ?? d?.error;
  if (typeof raw === "string" && raw) return raw;
  if (Array.isArray(raw)) return "Dados inválidos.";
  if (status === 401) return "Sua sessão expirou. Entre de novo.";
  if (status === 403) return "Você não tem permissão para isso.";
  if (status >= 500) return "O servidor falhou. Tente de novo em instantes.";
  return "Algo deu errado.";
}

export async function api<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api/backend/${path.replace(/^\//, "")}`, {
    ...init,
    headers: init.body && !(init.body instanceof FormData)
      ? { "Content-Type": "application/json", ...(init.headers || {}) }
      : init.headers,
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    // Sessão perdida (refresh também expirou): volta ao login.
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    // Recarga completa de propósito: limpa o estado de todas as telas.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `/entrar?next=${next}`;
  }
  if (!res.ok) throw new ApiError(res.status, messageFrom(data, res.status));
  // Várias rotas da API respondem 200 com {ok: false, error}.
  const body = data as { ok?: boolean } | null;
  if (body && body.ok === false) throw new ApiError(400, messageFrom(data, 400));
  return data as T;
}

export const json = (data: unknown): RequestInit => ({ body: JSON.stringify(data) });
