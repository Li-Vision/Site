import "server-only";

import { cookies } from "next/headers";

/*
 * Sessão do site = os tokens do Supabase devolvidos pela API (/auth/login),
 * guardados em cookies httpOnly: nenhum script da página consegue lê-los.
 *
 * `lv_user` guarda só nome/papel/avatar para desenhar a interface. Ele NÃO
 * autoriza nada: quem decide o que cada um pode fazer é a API, que valida o
 * token e o papel (role) em toda chamada.
 */

import {
  REFRESH_COOKIE,
  TOKEN_COOKIE,
  USER_COOKIE,
  parseUser,
  type SessionUser,
} from "@/lib/session-shared";

export { REFRESH_COOKIE, TOKEN_COOKIE, USER_COOKIE, parseUser, type SessionUser };

const base = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

const THIRTY_DAYS = 60 * 60 * 24 * 30;

type CookieStore = Awaited<ReturnType<typeof cookies>>;

export function writeTokens(store: CookieStore, token: string, refresh?: string | null) {
  store.set(TOKEN_COOKIE, token, { ...base, maxAge: THIRTY_DAYS });
  if (refresh) store.set(REFRESH_COOKIE, refresh, { ...base, maxAge: THIRTY_DAYS });
}

export function writeUser(store: CookieStore, user: SessionUser) {
  store.set(USER_COOKIE, encodeURIComponent(JSON.stringify(user)), { ...base, maxAge: THIRTY_DAYS });
}

export function clearSession(store: CookieStore) {
  for (const name of [TOKEN_COOKIE, REFRESH_COOKIE, USER_COOKIE]) store.delete(name);
}

/** Usuário da sessão atual (para a interface), ou null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  if (!store.get(TOKEN_COOKIE)) return null;
  return parseUser(store.get(USER_COOKIE)?.value);
}
