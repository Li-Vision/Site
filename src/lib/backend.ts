import "server-only";

import { cookies } from "next/headers";
import { REFRESH_COOKIE, TOKEN_COOKIE, clearSession, writeTokens } from "@/lib/session";

/** Origem da API (Render). Fixa: o token nunca vai para outro destino. */
export const API_URL = (process.env.LIVISION_API_URL || "https://li-vision-api.onrender.com").replace(/\/$/, "");

/*
 * Rotas da API que o navegador pode alcançar pelo proxy /api/backend/...
 * Qualquer outra (ex.: /admin/export-samples, /admin/import-samples) fica de
 * fora mesmo para admin: o painel não precisa delas e cada rota liberada é
 * superfície a mais. A API ainda valida login e papel em todas.
 */
const ALLOWED: [method: string, pattern: RegExp][] = [
  ["GET", /^auth\/profile$/],
  ["PUT", /^auth\/profile$/],
  ["POST", /^auth\/profile\/upload-avatar$/],
  ["GET", /^learning\/gestures(\/[\w-]+)?$/],
  ["POST", /^learning\/gestures(\/upload-image)?$/],
  ["PUT", /^learning\/gestures\/[\w-]+$/],
  ["DELETE", /^learning\/gestures\/[\w-]+$/],
  ["POST", /^collect\/video-frames$/],
  ["GET", /^collect\/audit-summary$/],
  ["POST", /^collect\/datasets\/[\w-]+\/quarantine-suspects$/],
  ["GET", /^collect\/ranking$/],
  ["GET", /^collect\/datasets$/],
  ["GET", /^collect\/datasets\/[\w-]+\/(stats|audit)$/],
  ["GET", /^collect\/datasets\/[\w-]+\/labels\/[^/]+\/example$/],
  ["PUT", /^collect\/datasets\/[\w-]+(\/labels\/[^/]+)?$/],
  ["DELETE", /^collect\/datasets\/[\w-]+(\/labels\/[^/]+)?$/],
  ["DELETE", /^collect\/samples\/[\w-]+$/],
  ["GET", /^collect\/quarantine(\/[\w-]+)?$/],
  ["POST", /^collect\/quarantine\/[\w-]+\/approve$/],
  ["DELETE", /^collect\/quarantine\/[\w-]+$/],
  ["GET", /^train\/models(\/[^/]+\/metrics)?$/],
  ["GET", /^train\/status\/(by-model\/)?[^/]+$/],
  ["POST", /^train\/(start|activate)$/],
  ["GET", /^admin\/state$/],
  ["POST", /^admin\/rules$/],
];

export function isAllowed(method: string, path: string): boolean {
  if (path.includes("..")) return false;
  return ALLOWED.some(([m, re]) => m === method && re.test(path));
}

/** Troca o refresh token por um novo par e grava nos cookies. */
async function refreshSession(): Promise<string | null> {
  const store = await cookies();
  const refresh = store.get(REFRESH_COOKIE)?.value;
  if (!refresh) return null;
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refresh }),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.token) return null;
    writeTokens(store, data.token, data.refresh_token);
    return data.token as string;
  } catch {
    return null;
  }
}

/**
 * Chama a API com o token da sessão. Se o token expirou (401), renova uma vez
 * e repete. Só use em Route Handlers / Server Actions (eles podem gravar os
 * cookies renovados).
 */
export async function backendFetch(
  path: string,
  init: Omit<RequestInit, "body"> & { body?: string | ArrayBuffer | null } = {},
) {
  // O corpo chega já lido (string/ArrayBuffer), não como stream: assim dá
  // para reenviá-lo depois de renovar a sessão.
  const store = await cookies();
  const send = (token?: string) => {
    const headers = new Headers(init.headers);
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return fetch(`${API_URL}/${path.replace(/^\//, "")}`, {
      ...init,
      headers,
      redirect: "error",
      cache: "no-store",
    });
  };

  const token = store.get(TOKEN_COOKIE)?.value;
  let res = await send(token);
  if (res.status === 401 && token) {
    const fresh = await refreshSession();
    if (fresh) res = await send(fresh);
    // Sessão morta (nem o refresh salvou): apaga os cookies. Sem isso o
    // proxy.ts ainda veria o token e devolveria /entrar para a área logada,
    // que tomaria 401 de novo — um loop de redirecionamentos.
    if (res.status === 401) clearSession(store);
  }
  return res;
}
