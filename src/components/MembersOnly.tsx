"use client";

import type { ReactNode } from "react";
import { useSession } from "@/components/use-session";

/**
 * Esconde de visitantes os atalhos para páginas que exigem login. É só
 * aparência: quem protege as páginas é o proxy.ts e a API.
 */
export function MembersOnly({ children }: { children: ReactNode }) {
  const [user] = useSession();
  return user ? <>{children}</> : null;
}
