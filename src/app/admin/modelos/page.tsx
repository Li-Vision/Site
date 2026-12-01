"use client";

import Link from "next/link";
import { useState } from "react";
import { Loading } from "@/components/Loading";
import { Badge, Button, ButtonLink, Card, Empty, ErrorBox, PageTitle } from "@/components/ui";
import { api, json } from "@/lib/api";
import { type ModelGroup, type ModelPart, pct } from "@/lib/admin-types";
import { useApi } from "@/lib/use-api";

export default function ModelosPage() {
  const { data, error, loading, slow, reload } = useApi<{ models: ModelGroup[] }>("train/models");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const activate = async (name: string) => {
    if (!window.confirm(`Ativar ${name}? O servidor passa a reconhecer com este modelo nas próximas conexões.`)) return;
    setBusy(name);
    setMsg(null);
    try {
      await api("train/activate", { method: "POST", ...json({ model_id: name }) });
      setMsg({ ok: true, text: `${name} ativado. Conexões novas do app já usam este modelo.` });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(null);
    }
  };

  if (loading) return <Loading slow={slow} />;
  if (error) return <ErrorBox onRetry={reload}>{error}</ErrorBox>;
  const models = data?.models ?? [];

  return (
    <>
      <PageTitle title="Modelos">
        <ButtonLink href="/admin/treino">Treinar modelo</ButtonLink>
      </PageTitle>
      {msg && <p className={`mb-4 rounded-lg p-3 text-sm ${msg.ok ? "bg-success/15 text-success" : "bg-danger/15 text-error"}`}>{msg.text}</p>}
      {models.length === 0 ? (
        <Empty title="Nenhum modelo treinado">Treine o primeiro a partir de um dataset.</Empty>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {models.map((m) => (
            <Card key={m.name}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <Link href={`/admin/modelos/${encodeURIComponent(m.name)}`} className="text-xl font-bold hover:text-primary">{m.name}</Link>
                <div className="flex gap-2">
                  <ButtonLink variant="ghost" href={`/admin/modelos/${encodeURIComponent(m.name)}`}>Ver métricas</ButtonLink>
                  <Button variant="outline" disabled={busy === m.name} onClick={() => activate(m.name)}>
                    {busy === m.name ? "Ativando…" : "Ativar"}
                  </Button>
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Part title="Estático (letras)" part={m.static_model} />
                <Part title="Dinâmico (gestos)" part={m.dynamic_model} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

function Part({ title, part }: { title: string; part: ModelPart | null }) {
  if (!part) return <div className="rounded-lg bg-bg-alt p-4 text-sm text-subtle">{title}: não treinado</div>;
  const acc = part.accuracy;
  const tone = acc == null ? "gray" : acc >= 0.9 ? "green" : acc >= 0.75 ? "orange" : "red";
  return (
    <div className="rounded-lg bg-bg-alt p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted">{title}</span>
        <Badge tone={tone}>{pct(acc)}</Badge>
      </div>
      <p className="mt-2 text-xs text-subtle">
        {(part.total_samples_trained ?? 0).toLocaleString("pt-BR")} amostras
        {part.updated_at && ` · ${new Date(part.updated_at).toLocaleDateString("pt-BR")}`}
      </p>
    </div>
  );
}
