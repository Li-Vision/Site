"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Badge, Button, Card, ErrorBox, Field, PageTitle } from "@/components/ui";
import type { Dataset } from "@/lib/admin-types";
import { api, json } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { extractLandmarks, MAX_SECONDS, type VideoLandmarks } from "@/lib/video-landmarks";

type Stats = {
  video_frames: number; frames_in_range: number; frames_usable: number;
  still_windows: number; samples: number;
};
type Saved = { accepted: number; suspect: number; rejected: number; error: number; pending: number; errors: string[] };
type Reply = { stats: Stats; result?: Saved };

/** Limite do corpo de uma requisição na Vercel (~4,5 MB), com folga. */
const MAX_BYTES = 4 * 1024 * 1024;

export default function VideoPage() {
  const datasets = useApi<{ datasets: Dataset[] }>("collect/datasets");
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState<"static" | "dynamic">("static");
  const [label, setLabel] = useState("");
  const [dataset, setDataset] = useState("");
  const [mirrored, setMirrored] = useState(false);
  const [oneHand, setOneHand] = useState(false);
  const [holistic, setHolistic] = useState(true);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ stats: Stats; body: object } | null>(null);
  const [saved, setSaved] = useState<Saved | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const extracted = useRef<{ key: string; data: VideoLandmarks } | null>(null);

  /** Qualquer mudança no formulário invalida a análise anterior. */
  const changed = <T,>(set: (v: T) => void) => (value: T) => {
    set(value);
    setPreview(null);
    setSaved(null);
    setError(null);
  };

  const seconds = (text: string) => (text.trim() === "" ? null : Number(text.replace(",", ".")));
  const names = datasets.data?.datasets.filter((d) => d.type === kind).map((d) => d.name) ?? [];
  const ready = !!file && !!label.trim() && !!dataset.trim() && !busy;

  const analyze = async () => {
    if (!file) return;
    setError(null);
    setPreview(null);
    setSaved(null);
    try {
      const from = seconds(start) ?? 0;
      const to = seconds(end);
      if (Number.isNaN(from) || Number.isNaN(to)) throw new Error("Início e Fim devem ser números (segundos).");
      // Detectar de novo só quando o arquivo, o trecho ou os canais mudam.
      const key = [file.name, file.size, file.lastModified, from, to, holistic, mirrored].join("|");
      if (extracted.current?.key !== key) {
        setBusy("Carregando os detectores…");
        const data = await extractLandmarks(file, {
          holistic, mirrored, start: from, end: to, canvas: canvas.current,
          onProgress: (f) => setBusy(`Analisando o vídeo… ${Math.round(f * 100)}%`),
        });
        extracted.current = { key, data };
      }
      const body = {
        ...extracted.current.data, kind, label: label.trim(), dataset_name: dataset.trim(),
        one_hand: oneHand, holistic, start: from, end: to,
      };
      if (new Blob([JSON.stringify(body)]).size > MAX_BYTES) {
        throw new Error("O trecho gera dados demais para enviar de uma vez. Diminua o intervalo entre Início e Fim.");
      }
      setBusy("Calculando as amostras…");
      const reply = await api<Reply>("collect/video-frames", { method: "POST", ...json({ ...body, commit: false }) });
      setPreview({ stats: reply.stats, body });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    if (!preview) return;
    setError(null);
    setBusy("Gravando e validando…");
    try {
      const reply = await api<Reply>("collect/video-frames", { method: "POST", ...json({ ...preview.body, commit: true }) });
      setSaved(reply.result ?? null);
      setPreview(null);
      datasets.reload();
    } catch (e) {
      // A gravação pode ter começado antes da falha: não oferecer repetir às cegas.
      setPreview(null);
      setError(`${e instanceof Error ? e.message : String(e)} Confira o dataset antes de gravar de novo.`);
    } finally {
      setBusy(null);
    }
  };

  const check = (value: boolean, set: (v: boolean) => void, text: string, hint: string) => (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="mt-1" checked={value} disabled={!!busy} onChange={(e) => changed(set)(e.target.checked)} />
      <span className="text-sm">
        {text}
        <span className="block text-xs text-subtle">{hint}</span>
      </span>
    </label>
  );

  return (
    <>
      <PageTitle title="Importar vídeo" />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="space-y-5">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-fg-alt">Vídeo (MP4 ou WebM)</span>
            <input type="file" accept="video/mp4,video/webm,video/quicktime" disabled={!!busy}
              className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-surface-alt file:px-3 file:py-2 file:text-fg"
              onChange={(e) => changed(setFile)(e.target.files?.[0] ?? null)} />
            <span className="mt-1 block text-xs text-subtle">O vídeo não sai do seu computador: só os pontos detectados são enviados.</span>
          </label>

          <div className="flex gap-2">
            {(["static", "dynamic"] as const).map((k) => (
              <Button key={k} variant={kind === k ? "primary" : "ghost"} disabled={!!busy} aria-pressed={kind === k}
                onClick={() => changed(setKind)(k)}>
                {k === "static" ? "Estático (pose parada)" : "Dinâmico (com movimento)"}
              </Button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Sinal" value={label} disabled={!!busy} placeholder="ex.: TE AMO"
              onChange={(e) => changed(setLabel)(e.target.value.toUpperCase())} />
            <Field label="Dataset" value={dataset} disabled={!!busy} placeholder="novo ou existente" list="datasets-video"
              onChange={(e) => changed(setDataset)(e.target.value.toUpperCase())} />
            <datalist id="datasets-video">{names.map((n) => <option key={n} value={n} />)}</datalist>
            <Field label="Início (s)" value={start} disabled={!!busy} inputMode="decimal" placeholder="0"
              onChange={(e) => changed(setStart)(e.target.value)} />
            <Field label="Fim (s)" value={end} disabled={!!busy} inputMode="decimal" placeholder="final"
              hint={`Até ${MAX_SECONDS} s por vez. Deixe de fora o que não é o sinal.`}
              onChange={(e) => changed(setEnd)(e.target.value)} />
          </div>

          <div className="space-y-3">
            {check(mirrored, setMirrored, "O vídeo já está espelhado", "Típico de selfie: textos na roupa aparecem invertidos.")}
            {check(oneHand, setOneHand, "Sinal de uma mão só", "Ignora a outra mão parada (fica a mais alta).")}
            {check(holistic, setHolistic, "Incluir corpo e rosto", "Use para datasets holísticos.")}
          </div>

          {error && <ErrorBox>{error}</ErrorBox>}
          <Button className="w-full py-3" disabled={!ready} onClick={analyze}>
            {busy ?? "Analisar vídeo"}
          </Button>
        </Card>

        <Card className="space-y-4">
          <h2 className="font-semibold">Prévia</h2>
          <canvas ref={canvas} className="mx-auto max-h-[420px] max-w-full rounded-lg bg-bg-alt" aria-label="Frame analisado com as mãos detectadas" />

          {preview && (
            <div className="space-y-3 text-sm">
              <p>
                <Badge tone={preview.stats.samples ? "cyan" : "orange"}>{preview.stats.samples} amostras</Badge>{" "}
                <span className="text-muted">
                  {preview.stats.frames_usable} de {preview.stats.frames_in_range} frames aproveitáveis
                  {preview.stats.still_windows > 0 && ` · ${preview.stats.still_windows} janelas paradas descartadas`}
                </span>
              </p>
              {preview.stats.samples === 0 ? (
                <p className="text-warning">
                  Nada para gravar. Confira se a mão aparece no trecho{kind === "dynamic" && " por pelo menos 1 s seguido e em movimento"}.
                </p>
              ) : (
                <Button className="w-full" disabled={!!busy} onClick={save}>
                  Gravar {preview.stats.samples} amostras de {label.trim()}
                </Button>
              )}
            </div>
          )}

          {saved && (
            <div className="space-y-2 text-sm">
              <p className="flex flex-wrap gap-2">
                <Badge tone="green">{saved.accepted} aceitas</Badge>
                {saved.suspect > 0 && <Badge tone="orange">{saved.suspect} na quarentena</Badge>}
                {saved.rejected > 0 && <Badge tone="red">{saved.rejected} rejeitadas</Badge>}
                {saved.error > 0 && <Badge tone="red">{saved.error} com erro</Badge>}
                {saved.pending > 0 && <Badge>{saved.pending} ainda validando</Badge>}
              </p>
              {saved.errors.map((m) => <p key={m} className="text-xs text-error">{m}</p>)}
              <p className="text-muted">
                {saved.suspect > 0 && <><Link href="/admin/quarentena" className="text-primary hover:underline">Revisar quarentena</Link> · </>}
                <Link href="/admin/treino" className="text-primary hover:underline">Treinar modelo →</Link>
              </p>
            </div>
          )}

          {!preview && !saved && !busy && <p className="text-sm text-muted">A análise mostra quantas amostras sairiam antes de gravar qualquer coisa.</p>}
        </Card>
      </div>
    </>
  );
}
