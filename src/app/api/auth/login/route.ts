import { cookies } from "next/headers";
import { API_URL } from "@/lib/backend";
import { writeTokens, writeUser } from "@/lib/session";

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  if (!email || !password) {
    return Response.json({ detail: "Informe e-mail e senha." }, { status: 400 });
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });
  } catch {
    return Response.json({ detail: "Servidor indisponível. Tente de novo em instantes." }, { status: 502 });
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.token) {
    // A API responde 401 com o erro técnico do Supabase; o usuário vê só isto.
    return Response.json({ detail: "E-mail ou senha incorretos." }, { status: 401 });
  }

  const store = await cookies();
  writeTokens(store, data.token, data.refresh_token);
  const user = {
    id: data.user_id,
    name: data.full_name || "",
    email: data.email,
    role: data.role || "member",
    avatarUrl: data.avatar_url ?? null,
  };
  writeUser(store, user);
  return Response.json({ ok: true, user });
}
