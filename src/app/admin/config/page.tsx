"use client";

import { useState } from "react";
import { Loading } from "@/components/Loading";
import { Button, Card, ErrorBox, PageTitle } from "@/components/ui";
import { api, json } from "@/lib/api";
import { useApi } from "@/lib/use-api";

type State = { rules_enabled: boolean; default_detection_mode: string; detection: Record<string, unknown> };

export default function ConfigPage() {
  const { data, error, loading, slow, reload, setData } = useApi<State>("admin/state");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const toggleRules = async () => {
    if (!data) return;
    const next = !data.rules_enabled;
    if (next && !window.confirm("Ligar as regras lógicas? Elas competem com os modelos e podem gerar leituras erradas de A–E.")) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ rules_enabled: boolean }>("admin/rules", { method: "POST", ...json({ enabled: next }) });
      setData({ ...data, rules_enabled: r.rules_enabled });
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loading slow={slow} />;
  if (error || !data) return <ErrorBox onRetry={reload}>{error ?? "Falha ao ler a configuração."}</ErrorBox>;

  return (
    <>
      <PageTitle title="Configurações do servidor" />
      <div className="max-w-2xl space-y-4">
        <Card className="flex items-center justify-between gap-6">
          <div>
            <h2 className="font-semibold">Regras lógicas (A–E)</h2>
            <p className="mt-1 text-sm text-muted">Detectores por regra fixa, anteriores aos modelos. Desligadas por padrão.</p>
          </div>
          <Button variant={data.rules_enabled ? "danger" : "outline"} disabled={busy} onClick={toggleRules}>
            {data.rules_enabled ? "Desligar" : "Ligar"}
          </Button>
        </Card>
        <Card>
          <h2 className="font-semibold">Detecção padrão</h2>
          <p className="mt-1 text-sm text-muted">Modo usado quando o app não escolhe: <span className="text-fg">{data.default_detection_mode}</span></p>
          <pre className="mt-3 overflow-auto rounded-lg bg-bg-alt p-3 font-mono text-xs text-fg-alt">{JSON.stringify(data.detection, null, 2)}</pre>
        </Card>
        {err && <ErrorBox>{err}</ErrorBox>}
      </div>
    </>
  );
}
