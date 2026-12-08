"use client";

import { useCallback, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { AvatarPanel, type AvatarStatus } from "./AvatarPanel";

const EXAMPLES = ["Bom dia, tudo bem?", "Meu nome é Ana.", "Obrigado pela ajuda!"];

export function TranslateForm() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [text, setText] = useState("");
  const [status, setStatus] = useState<AvatarStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const [lastTranslated, setLastTranslated] = useState("");
  const ready = status === "ready";

  const retry = useCallback(() => {
    setStatus("loading");
    setAttempt((n) => n + 1);
  }, []);

  const submit = (value = text) => {
    const clean = value.trim();
    if (!clean || !ready) return;
    frameRef.current?.contentWindow?.postMessage({ source: "lv-traduzir", text: clean }, window.location.origin);
    setLastTranslated(clean);
  };

  return (
    <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label htmlFor="texto" className="sr-only">Texto em português</label>
        <textarea
          id="texto"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          maxLength={500}
          placeholder="Digite aqui o que você quer ver em Libras…"
          className="w-full resize-y rounded-xl border border-line bg-bg-alt p-4 text-lg outline-none placeholder:text-subtle focus:border-primary"
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={!ready || !text.trim()} className="px-6 py-3 text-base">
            Traduzir para Libras
          </Button>
          <span className="text-xs text-subtle">{text.length}/500</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              disabled={!ready}
              onClick={() => {
                setText(ex);
                submit(ex);
              }}
              className="rounded-full border border-line px-3 py-1 text-sm text-muted hover:border-line-cyan hover:text-fg disabled:opacity-50"
            >
              {ex}
            </button>
          ))}
        </div>
      </form>

      <figure className="mx-auto w-fit">
        <AvatarPanel frameRef={frameRef} status={status} onStatus={setStatus} onRetry={retry} attempt={attempt} />
        {lastTranslated && (
          <figcaption className="mt-3 line-clamp-3 w-0 min-w-full text-center text-sm text-fg-alt">
            {lastTranslated}
          </figcaption>
        )}
      </figure>
    </div>
  );
}
