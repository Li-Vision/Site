import { NextRequest, NextResponse } from "next/server";
import { TOKEN_COOKIE, USER_COOKIE, parseUser } from "@/lib/session-shared";

/*
 * Site FECHADO: sem login só existem a tela de entrar e a de recuperar senha.
 * Todo o resto — inclusive a página inicial — exige sessão.
 *
 * A regra é invertida de propósito: em vez de listar o que é protegido, lista-se
 * o que é público. Uma página criada amanhã já nasce protegida; esquecer de
 * incluí-la numa lista nunca a deixa aberta por engano.
 *
 * Checagem OTIMISTA (só cookie, sem chamar a API), como recomenda o guia de
 * autenticação do Next: tira da frente quem nem está logado. A proteção de
 * verdade é a API, que valida token e papel em cada dado pedido — forjar o
 * cookie `lv_user` só abriria uma tela vazia.
 */

const PUBLIC = ["/entrar", "/recuperar-senha"];
/** Páginas de acesso que não fazem sentido para quem já está logado. */
const GUEST_ONLY = ["/entrar"];

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const hasToken = !!req.cookies.get(TOKEN_COOKIE)?.value;
  const user = parseUser(req.cookies.get(USER_COOKIE)?.value);
  const home = user?.role === "admin" ? "/admin" : "/";

  if (!hasToken && !PUBLIC.includes(pathname)) {
    const url = new URL("/entrar", req.url);
    // Guarda o destino (menos a raiz, que é o padrão) para voltar depois do login.
    if (pathname !== "/") url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if ((pathname === "/admin" || pathname.startsWith("/admin/")) && user?.role !== "admin") {
    return NextResponse.redirect(new URL("/", req.url));
  }
  if (hasToken && GUEST_ONLY.includes(pathname)) {
    return NextResponse.redirect(new URL(home, req.url));
  }
  return NextResponse.next();
}

export const config = {
  /*
   * Tudo, exceto: rotas de API (a de login precisa estar aberta e as demais
   * são protegidas pelo próprio token), arquivos internos do Next e os
   * arquivos estáticos de /public.
   */
  matcher: ["/((?!api/|_next/|icon\\.png|logo\\.png|.*\\.(?:png|jpg|jpeg|svg|ico|webp|txt|xml)$).*)"],
};
