import { API_URL } from "@/lib/backend";

export async function POST(req: Request) {
  const { email } = await req.json().catch(() => ({}));
  if (!email) return Response.json({ detail: "Informe o e-mail." }, { status: 400 });
  try {
    await fetch(`${API_URL}/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
      cache: "no-store",
    });
  } catch {
    // A API sempre responde ok (não revela quem tem conta); aqui também.
  }
  return Response.json({ ok: true });
}
