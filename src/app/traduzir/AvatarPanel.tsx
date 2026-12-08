"use client";

import { useEffect, type RefObject } from "react";
import { Button, Spinner } from "@/components/ui";

export type AvatarStatus = "loading" | "ready" | "failed";

/** Sem resposta do iframe neste prazo (script bloqueado, sem rede), desiste. */
const LOAD_TIMEOUT_MS = 60000;

/*
 * Avatar do VLibras num espaço fixo da tela, como na transcrição do app.
 *
 * O widget tem tamanho próprio (260×373, medido no navegador) e se encosta à
 * direita, centralizado na altura. Por isso o iframe é fixo em 276×389 (8px de
 * folga) e o aumento em telas grandes é feito por escala, não por tamanho.
 */
export function AvatarPanel({
  frameRef,
  status,
  onStatus,
  onRetry,
  attempt,
}: {
  frameRef: RefObject<HTMLIFrameElement | null>;
  status: AvatarStatus;
  onStatus: (status: AvatarStatus) => void;
  onRetry: () => void;
  /** Muda a cada nova tentativa, para recriar o iframe do zero. */
  attempt: number;
}) {
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frameRef.current?.contentWindow) return;
      if (event.data?.source !== "lv-vlibras") return;
      if (event.data.type === "ready" || event.data.type === "failed") onStatus(event.data.type);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [frameRef, onStatus]);

  useEffect(() => {
    if (status !== "loading") return;
    const timer = setTimeout(() => onStatus("failed"), LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [status, attempt, onStatus]);

  return (
    <div
      data-fixed-avatar
      className="relative h-[calc(389px*var(--s))] w-[calc(276px*var(--s))] overflow-hidden rounded-2xl border border-line bg-bg-alt [--s:1] lg:[--s:1.3]"
    >
      <iframe
        key={attempt}
        ref={frameRef}
        src="/vlibras-player.html"
        title="Avatar do VLibras"
        className="h-[389px] w-[276px] origin-top-left scale-[var(--s)]"
      />
      {status !== "ready" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-bg-alt p-6 text-center text-sm text-muted">
          {status === "loading" ? (
            <Spinner label="Carregando o avatar…" />
          ) : (
            <>
              <p>O avatar do VLibras não carregou. Verifique a conexão.</p>
              <Button type="button" variant="outline" onClick={onRetry}>Tentar de novo</Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
