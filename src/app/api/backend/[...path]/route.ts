import { NextRequest } from "next/server";
import { backendFetch, isAllowed } from "@/lib/backend";
import { TOKEN_COOKIE } from "@/lib/session-shared";

/*
 * Proxy do navegador para a API (padrão backend-for-frontend): o cliente chama
 * /api/backend/<rota>, o servidor anexa o token da sessão (cookie httpOnly) e
 * repassa. Só rotas da lista em lib/backend.ts passam, e só com sessão.
 */

const MAX_BODY = 8 * 1024 * 1024; // uploads de imagem/avatar

async function handle(req: NextRequest, ctx: RouteContext<"/api/backend/[...path]">) {
  // Site fechado: sem sessão nada passa, nem as rotas que a própria API deixa
  // abertas (lista de datasets, ranking). Sem isto o proxy as serviria a
  // qualquer visitante.
  if (!req.cookies.get(TOKEN_COOKIE)?.value) {
    return Response.json({ detail: "Entre para continuar." }, { status: 401 });
  }

  const { path } = await ctx.params;
  const joined = path.map(encodeURIComponent).join("/");
  const method = req.method.toUpperCase();

  if (!isAllowed(method, path.join("/"))) {
    return Response.json({ detail: "Rota não permitida." }, { status: 404 });
  }

  let body: ArrayBuffer | undefined;
  if (method !== "GET" && method !== "DELETE") {
    body = await req.arrayBuffer();
    if (body.byteLength > MAX_BODY) {
      return Response.json({ detail: "Arquivo grande demais (máx. 8 MB)." }, { status: 413 });
    }
  }

  // Repassa só o que a API precisa: nunca os cookies do usuário.
  const headers: Record<string, string> = {};
  const type = req.headers.get("content-type");
  if (type) headers["Content-Type"] = type;

  try {
    const upstream = await backendFetch(`${joined}${req.nextUrl.search}`, { method, headers, body });
    const out = new Headers();
    const upstreamType = upstream.headers.get("content-type");
    if (upstreamType) out.set("Content-Type", upstreamType);
    out.set("Cache-Control", "no-store");
    return new Response(upstream.body, { status: upstream.status, headers: out });
  } catch {
    return Response.json(
      { detail: "Não foi possível falar com o servidor do Li-Vision. Tente de novo em instantes." },
      { status: 502 },
    );
  }
}

export { handle as GET, handle as POST, handle as PUT, handle as DELETE };
