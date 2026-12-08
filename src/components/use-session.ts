"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { SessionUser } from "@/lib/session-shared";

/**
 * Usuário logado, vindo de /api/auth/session depois que a página abre (ler o
 * cookie no servidor tiraria a página inicial do modo estático).
 * `undefined` = ainda não se sabe; `null` = visitante.
 */
export function useSession() {
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);

  useEffect(() => {
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setUser(d.user ?? null))
      .catch(() => setUser(null));
  }, [pathname]);

  return [user, setUser] as const;
}
