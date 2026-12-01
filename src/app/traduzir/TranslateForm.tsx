"use client";

import { useState } from "react";
import { Button, ErrorBox } from "@/components/ui";
import { translateWithVLibras } from "@/components/VLibras";

const EXAMPLES = ["Bom dia, tudo bem?", "Meu nome é Ana.", "Obrigado pela ajuda!"];

export function TranslateForm() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (value = text) => {
    const clean = value.trim();
    if (!clean) return;
    setBusy(true);
    setError(null);
    try {
      await translateWithVLibras(clean);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="mt-8 space-y-4"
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
        <Button type="submit" disabled={busy || !text.trim()} className="px-6 py-3 text-base">
          {busy ? "Abrindo o avatar…" : "Traduzir para Libras"}
        </Button>
        <span className="text-xs text-subtle">{text.length}/500</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => {
              setText(ex);
              submit(ex);
            }}
            className="rounded-full border border-line px-3 py-1 text-sm text-muted hover:border-line-cyan hover:text-fg"
          >
            {ex}
          </button>
        ))}
      </div>
      {error && <ErrorBox>{error}</ErrorBox>}
    </form>
  );
}
