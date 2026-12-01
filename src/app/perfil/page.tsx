"use client";

import { useRef, useState } from "react";
import { Avatar } from "@/components/SiteHeader";
import { Loading } from "@/components/Loading";
import { Button, Card, ErrorBox, Field } from "@/components/ui";
import { api, json } from "@/lib/api";
import { levelFor } from "@/lib/levels";
import { useApi } from "@/lib/use-api";

type Profile = { id: string; full_name: string; role: string; avatar_url: string | null };

export default function PerfilPage() {
  const { data, error, loading, slow, reload, setData } = useApi<{ profile: Profile }>("auth/profile");
  const ranking = useApi<{ ranking: { user_id: string; samples: number }[] }>("collect/ranking");
  // Rascunho do nome: null = mostrar o salvo no perfil.
  const [draftName, setName] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const profile = data?.profile;
  const name = draftName ?? profile?.full_name ?? "";

  const syncHeader = (patch: Record<string, unknown>) =>
    fetch("/api/auth/session", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });

  const saveName = async () => {
    setBusy(true); setErr(null); setMsg(null);
    try {
      await api("auth/profile", { method: "PUT", ...json({ full_name: name.trim() }) });
      await syncHeader({ name: name.trim() });
      setData((d) => (d ? { profile: { ...d.profile, full_name: name.trim() } } : d));
      setName(null);
      setMsg("Nome atualizado.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const uploadAvatar = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) return setErr("Imagem grande demais (máx. 5 MB).");
    setBusy(true); setErr(null); setMsg(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await api<{ avatar_url?: string; url?: string }>("auth/profile/upload-avatar", { method: "POST", body: form });
      const url = res.avatar_url ?? res.url ?? null;
      await syncHeader({ avatarUrl: url });
      setData((d) => (d ? { profile: { ...d.profile, avatar_url: url } } : d));
      setMsg("Foto atualizada.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="mx-auto max-w-2xl px-4 py-10"><Loading slow={slow} /></div>;
  if (error || !profile) return <div className="mx-auto max-w-2xl px-4 py-10"><ErrorBox onRetry={reload}>{error ?? "Perfil não encontrado."}</ErrorBox></div>;

  const samples = ranking.data?.ranking.find((r) => r.user_id === profile.id)?.samples ?? 0;
  const lv = levelFor(samples);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-bold">Meu perfil</h1>
      <Card className="mt-8 flex flex-wrap items-center gap-6">
        <button onClick={() => fileRef.current?.click()} className="group relative" disabled={busy} aria-label="Trocar foto">
          <Avatar user={{ id: profile.id, name: profile.full_name, role: profile.role, avatarUrl: profile.avatar_url }} size={88} />
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/60 text-xs opacity-0 transition group-hover:opacity-100">Trocar</span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])} />
        <div>
          <p className="text-xl font-semibold">{profile.full_name || "Sem nome"}</p>
          <p className="text-sm" style={{ color: lv.color }}>{lv.title} · {samples.toLocaleString("pt-BR")} amostras doadas</p>
          {profile.role === "admin" && <p className="mt-1 text-xs text-primary">Administrador</p>}
        </div>
      </Card>

      <Card className="mt-6 space-y-4">
        <Field label="Nome" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
        <Button onClick={saveName} disabled={busy || !name.trim() || name.trim() === profile.full_name}>Salvar</Button>
        {msg && <p className="text-sm text-success">{msg}</p>}
        {err && <ErrorBox>{err}</ErrorBox>}
      </Card>
    </div>
  );
}
