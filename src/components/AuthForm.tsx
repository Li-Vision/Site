"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, Card, ErrorBox, Field } from "@/components/ui";

type Mode = "login" | "forgot";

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
    const url = mode === "login" ? "/api/auth/login" : "/api/auth/forgot-password";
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
      } else {
        router.push(safeNext(params.get("next"), data.user?.role === "admin" ? "/admin" : "/"));
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const title = mode === "login" ? "Entrar" : "Recuperar senha";

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="mb-8 flex flex-col items-center gap-3">
        <Image src="/logo.png" alt="" width={128} height={77} priority />
        <p className="text-2xl font-bold">
          Li<span className="text-primary">-Vision</span>
        </p>
      </div>
      <Card className="p-8">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mt-1 text-sm text-muted">
          {mode === "login" ? "Acesso restrito a quem tem conta. Use a mesma do app." : "Informe o e-mail da sua conta."}
        </p>

        {done ? (
          <p className="mt-6 rounded-lg bg-primary-dim p-4 text-sm text-primary">{done}</p>
        ) : (
          <form action={submit} className="mt-6 space-y-4">
            <Field label="E-mail" name="email" type="email" autoComplete="email" required />
            {mode === "login" && (
              <Field label="Senha" name="password" type="password" autoComplete="current-password" minLength={6} required />
            )}
            {error && <ErrorBox>{error}</ErrorBox>}
            <Button type="submit" disabled={busy} className="w-full py-3">
              {busy ? "Aguarde…" : title}
            </Button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-muted">
          {mode === "login" ? (
            <Link href="/recuperar-senha" className="text-primary hover:underline">Esqueci minha senha</Link>
          ) : (
            <Link href="/entrar" className="text-primary hover:underline">Voltar para o login</Link>
          )}
        </p>
        {mode === "login" && (
          <p className="mt-3 text-center text-xs text-subtle">Ainda não tem conta? Crie pelo app do Li-Vision.</p>
        )}
      </Card>
    </div>
  );
}
