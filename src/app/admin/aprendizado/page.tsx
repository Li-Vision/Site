"use client";

import { useMemo, useState } from "react";
import { Loading } from "@/components/Loading";
import { Badge, Button, Card, Empty, ErrorBox, Field, PageTitle } from "@/components/ui";
import { api, json } from "@/lib/api";
import { LEVELS, type Level, type LearningGesture } from "@/lib/learning";
import { useApi } from "@/lib/use-api";

type Draft = Omit<LearningGesture, "id"> & { id?: string };
const EMPTY: Draft = {
  name: "", level: "iniciante", category: "", module: "Libras", description: "",
  svg_initial: "", svg_movement: "", svg_final: "", is_active: true,
};
const IMAGES: { key: "svg_initial" | "svg_movement" | "svg_final"; label: string }[] = [
  { key: "svg_initial", label: "Início" },
  { key: "svg_movement", label: "Movimento" },
  { key: "svg_final", label: "Final" },
];

export default function AprendizadoAdmin() {
  const { data, error, loading, slow, reload } = useApi<{ items: LearningGesture[] }>("learning/gestures?include_inactive=true");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.items ?? []).filter((g) => !q || `${g.name} ${g.category}`.toLowerCase().includes(q));
  }, [data, query]);

  const upload = async (key: (typeof IMAGES)[number]["key"], file: File) => {
    if (file.size > 5 * 1024 * 1024) return setErr("Imagem grande demais (máx. 5 MB).");
    setBusy(true);
    setErr(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const r = await api<{ url: string }>("learning/gestures/upload-image", { method: "POST", body: form });
      setDraft((d) => (d ? { ...d, [key]: r.url } : d));
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!draft) return;
    if (!draft.name.trim() || !draft.category.trim() || !draft.description.trim()) {
      return setErr("Preencha nome, categoria e descrição.");
    }
    setBusy(true);
    setErr(null);
    const { id, ...body } = draft;
    try {
      await api(id ? `learning/gestures/${id}` : "learning/gestures", { method: id ? "PUT" : "POST", ...json(body) });
      setDraft(null);
      reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (g: LearningGesture) => {
    if (!window.confirm(`Excluir "${g.name}" do aprendizado? Para só esconder, desative.`)) return;
    try {
      await api(`learning/gestures/${g.id}`, { method: "DELETE" });
      reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  };

  if (loading) return <Loading slow={slow} />;
  if (error) return <ErrorBox onRetry={reload}>{error}</ErrorBox>;

  return (
    <>
      <PageTitle title="Conteúdo do aprender">
        <Button onClick={() => { setErr(null); setDraft({ ...EMPTY }); }}>Novo gesto</Button>
      </PageTitle>

      <div className="grid gap-6 xl:grid-cols-[1fr_minmax(420px,480px)]">
        <div>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nome ou categoria…"
            className="mb-4 w-full rounded-lg border border-line bg-bg-alt px-3 py-2 outline-none focus:border-primary" />
          {items.length === 0 ? <Empty title="Nenhum gesto cadastrado" /> : (
            <div className="overflow-hidden rounded-xl border border-line">
              <table className="w-full text-sm">
                <thead className="bg-surface text-left text-muted">
                  <tr><th className="p-3">Gesto</th><th className="p-3">Nível</th><th className="p-3">Categoria</th><th className="p-3">Imagens</th><th className="p-3" /></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {items.map((g) => (
                    <tr key={g.id} className={draft?.id === g.id ? "bg-primary-dim" : "hover:bg-surface"}>
                      <td className="p-3 font-semibold">
                        {g.name} {g.is_active === false && <Badge tone="gray">inativo</Badge>}
                      </td>
                      <td className="p-3" style={{ color: LEVELS[g.level]?.color }}>{LEVELS[g.level]?.title ?? g.level}</td>
                      <td className="p-3 text-muted">{g.category}</td>
                      <td className="p-3 text-muted">{IMAGES.filter((i) => g[i.key]).length}/3</td>
                      <td className="p-3 text-right">
                        <button className="mr-3 text-primary hover:underline" onClick={() => { setErr(null); setDraft({ ...EMPTY, ...g }); }}>Editar</button>
                        <button className="text-error hover:underline" onClick={() => remove(g)}>Excluir</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {draft && (
          <Card className="h-fit space-y-4 xl:sticky xl:top-22">
            <h2 className="font-semibold">{draft.id ? `Editar ${draft.name}` : "Novo gesto"}</h2>
            <Field label="Nome" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-fg-alt">Nível</span>
                <select value={draft.level} onChange={(e) => setDraft({ ...draft, level: e.target.value as Level })}
                  className="w-full rounded-lg border border-line bg-bg-alt px-3 py-2.5 outline-none focus:border-primary">
                  {(Object.keys(LEVELS) as Level[]).map((l) => <option key={l} value={l}>{LEVELS[l].title}</option>)}
                </select>
              </label>
              <Field label="Categoria" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} placeholder="ex.: Alfabeto" />
            </div>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-fg-alt">Como fazer</span>
              <textarea rows={4} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="w-full rounded-lg border border-line bg-bg-alt p-3 outline-none focus:border-primary" />
            </label>
            <div className="grid grid-cols-3 gap-2">
              {IMAGES.map((img) => (
                <label key={img.key} className="block cursor-pointer">
                  <span className="mb-1 block text-xs text-muted">{img.label}</span>
                  <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg border border-dashed border-line bg-bg-alt hover:border-primary">
                    {draft[img.key] ? (
                      // eslint-disable-next-line @next/next/no-img-element -- prévia do upload
                      <img src={draft[img.key]!} alt="" className="h-full w-full object-contain p-1" />
                    ) : <span className="text-xs text-subtle">Enviar</span>}
                  </div>
                  <input type="file" accept="image/*" hidden disabled={busy}
                    onChange={(e) => e.target.files?.[0] && upload(img.key, e.target.files[0])} />
                </label>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={draft.is_active !== false} onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })} />
              Visível para os usuários
            </label>
            {err && <ErrorBox>{err}</ErrorBox>}
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setDraft(null)}>Cancelar</Button>
              <Button className="flex-1" disabled={busy} onClick={save}>{busy ? "Salvando…" : "Salvar"}</Button>
            </div>
          </Card>
        )}
      </div>
    </>
  );
}
