"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, Card, ErrorBox, Field } from "@/components/ui";

type Mode = "login" | "register" | "forgot";

/** Destino seguro depois do login: só caminhos internos. */
function safeNext(next: string | null, fallback: string) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const submit = async (form: FormData) => {
    setBusy(true);
    setError(null);
    const body = Object.fromEntries(form.entries());
    const url = { login: "/api/auth/login", register: "/api/auth/register", forgot: "/api/auth/forgot-password" }[mode];
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Não foi possível continuar.");

      if (mode === "forgot") {
        setDone("Se houver uma conta com esse e-mail, enviamos um link para criar uma nova senha.");
      } else if (data.confirmEmail) {
        setDone("Conta criada! Confirme o e-mail pelo link que enviamos e depois entre.");
      } else {
        const fallback = data.user?.role === "admin" ? "/admin" : "/aprender";
        router.push(safeNext(params.get("next"), fallback));
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const title = { login: "Entrar", register: "Criar conta", forgot: "Recuperar senha" }[mode];

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="p-8">
        <h1 className="text-2xl font-bold">{title}</h1>
        {mode === "login" && <p className="mt-1 text-sm text-muted">Use a mesma conta do app.</p>}

        {done ? (
          <p className="mt-6 rounded-lg bg-primary-dim p-4 text-sm text-primary">{done}</p>
        ) : (
          <form action={submit} className="mt-6 space-y-4">
            {mode === "register" && <Field label="Nome" name="name" autoComplete="name" required />}
            <Field label="E-mail" name="email" type="email" autoComplete="email" required />
            {mode !== "forgot" && (
              <Field
                label="Senha"
                name="password"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                minLength={6}
                required
                hint={mode === "register" ? "Pelo menos 6 caracteres." : undefined}
              />
            )}
            {error && <ErrorBox>{error}</ErrorBox>}
            <Button type="submit" disabled={busy} className="w-full py-3">
              {busy ? "Aguarde…" : title}
            </Button>
          </form>
        )}

        <div className="mt-6 space-y-2 text-center text-sm text-muted">
          {mode === "login" && (
            <>
              <p><Link href="/recuperar-senha" className="text-primary hover:underline">Esqueci minha senha</Link></p>
              <p>Não tem conta? <Link href="/cadastro" className="text-primary hover:underline">Criar conta</Link></p>
            </>
          )}
          {mode !== "login" && (
            <p>Já tem conta? <Link href="/entrar" className="text-primary hover:underline">Entrar</Link></p>
          )}
        </div>
      </Card>
    </div>
  );
}
