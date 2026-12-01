/** Nomes dos cookies e leitura do usuário — sem dependências de servidor (usado no proxy). */

export const TOKEN_COOKIE = "lv_token";
export const REFRESH_COOKIE = "lv_refresh";
export const USER_COOKIE = "lv_user";

export type SessionUser = {
  id: string;
  name: string;
  email?: string;
  role: "admin" | "member" | string;
  avatarUrl?: string | null;
};

export function parseUser(raw: string | undefined): SessionUser | null {
  if (!raw) return null;
  try {
    const user = JSON.parse(decodeURIComponent(raw));
    return user && typeof user.id === "string" ? user : null;
  } catch {
    return null;
  }
}
