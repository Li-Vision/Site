"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { MembersOnly } from "@/components/MembersOnly";
import { SiteHeader } from "@/components/SiteHeader";
import { VLibrasWidget } from "@/components/VLibras";

/** Telas de acesso (sem sessão): só o formulário, sem menu, rodapé nem widget. */
const BARE = ["/entrar", "/recuperar-senha"];

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (BARE.includes(pathname)) return <main className="flex-1">{children}</main>;

  return (
    <>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line py-8 text-sm text-subtle">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4">
          <p>© {new Date().getFullYear()} Li-Vision · Acessibilidade em Libras com visão computacional</p>
          <nav className="flex gap-4">
            <MembersOnly>
              <Link href="/traduzir" className="hover:text-fg">Traduzir</Link>
              <Link href="/aprender" className="hover:text-fg">Aprender</Link>
            </MembersOnly>
            <Link href="/#baixar" className="hover:text-fg">Baixar o app</Link>
          </nav>
        </div>
      </footer>
      <VLibrasWidget />
    </>
  );
}
