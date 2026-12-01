import { NextRequest, NextResponse } from "next/server";
import { TOKEN_COOKIE, USER_COOKIE, parseUser } from "@/lib/session-shared";

/*
 * Checagem OTIMISTA (só cookie, sem chamar a API), como recomenda o guia de
 * autenticação do Next: tira da frente quem nem está logado. A proteção de
 * verdade é a API, que valida token e papel em cada dado pedido — forjar o
 * cookie `lv_user` só abriria uma tela vazia.
 */

const LOGGED = ["/aprender", "/perfil", "/ranking", "/admin"];
const GUEST_ONLY = ["/entrar", "/cadastro"];

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const hasToken = !!req.cookies.get(TOKEN_COOKIE)?.value;
  const user = parseUser(req.cookies.get(USER_COOKIE)?.value);

  if (LOGGED.some((p) => pathname === p || pathname.startsWith(`${p}/`)) && !hasToken) {
    const url = new URL("/entrar", req.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if ((pathname === "/admin" || pathname.startsWith("/admin/")) && user?.role !== "admin") {
    return NextResponse.redirect(new URL("/aprender", req.url));
  }
  if (GUEST_ONLY.includes(pathname) && hasToken) {
    return NextResponse.redirect(new URL(user?.role === "admin" ? "/admin" : "/aprender", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/aprender/:path*", "/perfil", "/ranking", "/admin/:path*", "/entrar", "/cadastro"],
};
