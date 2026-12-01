import { cookies } from "next/headers";
import { API_URL } from "@/lib/backend";
import { writeTokens, writeUser } from "@/lib/session";

export async function POST(req: Request) {
  const { name, email, password } = await req.json().catch(() => ({}));
  if (!name || !email || !password) {
    return Response.json({ detail: "Preencha nome, e-mail e senha." }, { status: 400 });
  }
  if (String(password).length < 6) {
    return Response.json({ detail: "A senha precisa de pelo menos 6 caracteres." }, { status: 400 });
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_name: name, email, password }),
      cache: "no-store",
    });
  } catch {
    return Response.json({ detail: "Servidor indisponível. Tente de novo em instantes." }, { status: 502 });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = String(data?.detail || "");
    const msg = /already|registered|exists/i.test(detail)
      ? "Este e-mail já tem conta. Entre ou recupere a senha."
      : "Não foi possível criar a conta. Confira os dados e tente de novo.";
    return Response.json({ detail: msg }, { status: 400 });
  }

  // Sem token = o Supabase exige confirmar o e-mail antes do primeiro login.
  if (!data?.token) return Response.json({ ok: true, confirmEmail: true });

  const store = await cookies();
  writeTokens(store, data.token, data.refresh_token);
  const user = { id: data.user, name, email, role: "member", avatarUrl: null };
  writeUser(store, user);
  return Response.json({ ok: true, user });
}
