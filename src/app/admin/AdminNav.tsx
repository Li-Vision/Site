"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/admin", label: "Visão geral" },
  { href: "/admin/quarentena", label: "Quarentena" },
  { href: "/admin/datasets", label: "Datasets" },
  { href: "/admin/video", label: "Importar vídeo" },
  { href: "/admin/modelos", label: "Modelos" },
  { href: "/admin/treino", label: "Treinar" },
  { href: "/admin/aprendizado", label: "Conteúdo do aprender" },
  { href: "/admin/config", label: "Configurações" },
];

export function AdminNav() {
  const pathname = usePathname();
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  return (
    <aside className="sticky top-22 hidden h-fit w-56 shrink-0 lg:block">
      <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-subtle">Painel admin</p>
      <nav className="space-y-1" aria-label="Painel admin">
        {items.map((i) => (
          <Link key={i.href} href={i.href}
            className={`block rounded-lg px-3 py-2 text-sm transition ${active(i.href) ? "bg-primary-dim font-semibold text-primary" : "text-muted hover:bg-surface hover:text-fg"}`}>
            {i.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}

/** Navegação do painel em telas menores (o menu lateral some abaixo de lg). */
export function AdminNavCompact() {
  const pathname = usePathname();
  return (
    <nav className="mb-4 flex gap-1 overflow-x-auto lg:hidden" aria-label="Painel admin">
      {items.map((i) => (
        <Link key={i.href} href={i.href}
          className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm ${pathname === i.href ? "bg-primary-dim text-primary" : "text-muted"}`}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
