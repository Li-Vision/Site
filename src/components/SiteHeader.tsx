"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { SessionUser } from "@/lib/session-shared";

/*
 * Componente cliente de propósito: o estado de login vem de /api/auth/session
 * depois que a página abre. Se o cabeçalho lesse o cookie no servidor, toda
 * página (inclusive a inicial) deixaria de ser estática.
 */

const publicLinks = [
  { href: "/", label: "Início" },
  { href: "/traduzir", label: "Traduzir" },
  { href: "/aprender", label: "Aprender" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setUser(d.user ?? null))
      .catch(() => setUser(null));
  }, [pathname]);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMenu(false);
    router.push("/");
    router.refresh();
  };

  const links = user?.role === "admin" ? [...publicLinks, { href: "/admin", label: "Admin" }] : publicLinks;
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4">
        <Link href="/" className="flex items-center gap-2" aria-label="Li-Vision, início">
          <Image src="/logo.png" alt="" width={36} height={36} priority />
          <span className="text-lg font-bold">
            Li<span className="text-primary">-Vision</span>
          </span>
        </Link>

        <nav className="hidden gap-1 md:flex" aria-label="Principal">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                active(l.href) ? "bg-primary-dim text-primary" : "text-muted hover:text-fg"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {user === undefined ? null : user ? (
            <div className="relative">
              <button
                onClick={() => setMenu((m) => !m)}
                className="flex items-center gap-2 rounded-full border border-line py-1 pl-1 pr-3 text-sm hover:border-line-cyan"
                aria-expanded={menu}
              >
                <Avatar user={user} />
                <span className="max-w-32 truncate">{user.name || "Minha conta"}</span>
              </button>
              {menu && (
                <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-line bg-surface shadow-xl">
                  {[
                    { href: "/perfil", label: "Meu perfil" },
                    { href: "/ranking", label: "Ranking" },
                    ...(user.role === "admin" ? [{ href: "/admin", label: "Painel admin" }] : []),
                  ].map((i) => (
                    <Link key={i.href} href={i.href} onClick={() => setMenu(false)} className="block px-4 py-2.5 text-sm hover:bg-surface-alt">
                      {i.label}
                    </Link>
                  ))}
                  <button onClick={logout} className="block w-full px-4 py-2.5 text-left text-sm text-error hover:bg-surface-alt">
                    Sair
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/entrar" className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:text-fg">
                Entrar
              </Link>
              <Link href="/cadastro" className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-black hover:brightness-110">
                Criar conta
              </Link>
            </>
          )}
        </div>
      </div>
      {/* navegação compacta no celular */}
      <nav className="flex gap-1 overflow-x-auto border-t border-line px-2 py-1 md:hidden" aria-label="Principal">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm ${active(l.href) ? "text-primary" : "text-muted"}`}>
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

export function Avatar({ user, size = 28 }: { user: SessionUser; size?: number }) {
  if (user.avatarUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- URL do Storage muda a cada upload
    return <img src={user.avatarUrl} alt="" width={size} height={size} className="rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span
      className="flex items-center justify-center rounded-full bg-primary-dim text-xs font-bold text-primary"
      style={{ width: size, height: size }}
    >
      {(user.name || "?").slice(0, 1).toUpperCase()}
    </span>
  );
}
