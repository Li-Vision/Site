import { cookies } from "next/headers";
import { getSessionUser, writeUser } from "@/lib/session";

/** Usuário da sessão, para o cabeçalho (componente cliente). */
export async function GET() {
  return Response.json({ user: await getSessionUser() }, { headers: { "Cache-Control": "no-store" } });
}

/** Atualiza nome/avatar guardados para a interface depois de editar o perfil. */
export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ detail: "Sem sessão." }, { status: 401 });
  const { name, avatarUrl } = await req.json().catch(() => ({}));
  const next = {
    ...user,
    ...(typeof name === "string" ? { name } : {}),
    ...(avatarUrl !== undefined ? { avatarUrl } : {}),
  };
  writeUser(await cookies(), next);
  return Response.json({ user: next });
}
