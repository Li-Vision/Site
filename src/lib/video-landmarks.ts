"use client";

/*
 * Detecta mãos, corpo e rosto num vídeo, no próprio navegador. Só extrai os
 * pontos crus: espelho, proporção, janelas e validação ficam na API
 * (src/data_collection/video_samples.py), a mesma regra do script local.
 */

import {
  FaceLandmarker,
  FilesetResolver,
  HandLandmarker,
  type NormalizedLandmark,
  PoseLandmarker,
} from "@mediapipe/tasks-vision";

/** Frames analisados por segundo de vídeo. */
const ANALYSIS_FPS = 15;
/** Trecho máximo por importação: acima disso o envio passa do limite do servidor. */
export const MAX_SECONDS = 20;

export type VideoFrame = {
  t: number;
  hands: number[][][];
  pose?: number[][];
  face?: number[][];
};

export type VideoLandmarks = { width: number; height: number; frames: VideoFrame[] };

const round = (v: number) => Math.round(v * 10000) / 10000;
const xyz = (points: NormalizedLandmark[]) => points.map((p) => [round(p.x), round(p.y), round(p.z)]);

const HAND_BONES = HandLandmarker.HAND_CONNECTIONS;

/**
 * Imagem que vai para os detectores. O espelho de um vídeo "de selfie" é
 * desfeito aqui, ANTES de detectar: o app detecta na imagem crua da câmera, e
 * numa imagem espelhada o MediaPipe trocaria esquerda e direita do corpo.
 */
function render(input: HTMLCanvasElement, video: HTMLVideoElement, mirrored: boolean) {
  const ctx = input.getContext("2d");
  if (!ctx) throw new Error("O navegador não conseguiu preparar a imagem.");
  ctx.setTransform(mirrored ? -1 : 1, 0, 0, 1, mirrored ? input.width : 0, 0);
  ctx.drawImage(video, 0, 0);
}

function draw(canvas: HTMLCanvasElement, input: HTMLCanvasElement, hands: NormalizedLandmark[][]) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = input.width;
  canvas.height = input.height;
  ctx.drawImage(input, 0, 0);
  ctx.strokeStyle = "#00e5ff";
  ctx.lineWidth = Math.max(2, canvas.width / 250);
  for (const hand of hands) {
    for (const { start, end } of HAND_BONES) {
      ctx.beginPath();
      ctx.moveTo(hand[start].x * canvas.width, hand[start].y * canvas.height);
      ctx.lineTo(hand[end].x * canvas.width, hand[end].y * canvas.height);
      ctx.stroke();
    }
  }
}

/** Espera um evento do <video>, falhando se o arquivo não puder ser lido. */
function once(video: HTMLVideoElement, event: string) {
  return new Promise<void>((resolve, reject) => {
    const done = () => { cleanup(); resolve(); };
    const fail = () => { cleanup(); reject(new Error("O navegador não conseguiu ler este vídeo. Use MP4 (H.264) ou WebM.")); };
    const cleanup = () => {
      video.removeEventListener(event, done);
      video.removeEventListener("error", fail);
    };
    video.addEventListener(event, done);
    video.addEventListener("error", fail);
  });
}

export async function extractLandmarks(
  file: File,
  options: {
    holistic: boolean;
    /** O vídeo já está espelhado (selfie)? */
    mirrored: boolean;
    start: number;
    end: number | null;
    canvas: HTMLCanvasElement | null;
    onProgress: (fraction: number) => void;
  },
): Promise<VideoLandmarks> {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.preload = "auto";
  const detectors: { close: () => void }[] = [];
  try {
    const ready = once(video, "loadeddata");
    video.src = url;
    await ready;

    const end = Math.min(options.end ?? video.duration, video.duration);
    const start = Math.max(0, options.start);
    if (!(end > start)) throw new Error("O trecho escolhido está vazio.");
    if (end - start > MAX_SECONDS) {
      throw new Error(`Escolha um trecho de até ${MAX_SECONDS} s (use Início e Fim).`);
    }

    const wasm = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
    const base = (name: string) => ({
      baseOptions: { modelAssetPath: `/mediapipe/${name}` },
      runningMode: "VIDEO" as const,
    });
    const hands = await HandLandmarker.createFromOptions(wasm, { ...base("hand_landmarker.task"), numHands: 2 });
    detectors.push(hands);
    let pose: PoseLandmarker | null = null;
    let face: FaceLandmarker | null = null;
    if (options.holistic) {
      pose = await PoseLandmarker.createFromOptions(wasm, base("pose_landmarker_lite.task"));
      detectors.push(pose);
      face = await FaceLandmarker.createFromOptions(wasm, base("face_landmarker.task"));
      detectors.push(face);
    }

    const input = document.createElement("canvas");
    input.width = video.videoWidth;
    input.height = video.videoHeight;

    const total = Math.floor((end - start) * ANALYSIS_FPS) + 1;
    const frames: VideoFrame[] = [];
    for (let i = 0; i < total; i++) {
      const t = Math.min(start + i / ANALYSIS_FPS, video.duration - 0.001);
      if (Math.abs(video.currentTime - t) > 1e-4) {
        const seeked = once(video, "seeked");
        video.currentTime = t;
        await seeked;
      }
      const ts = Math.round((i * 1000) / ANALYSIS_FPS);
      render(input, video, options.mirrored);
      const handResult = hands.detectForVideo(input, ts);
      const frame: VideoFrame = { t: round(t), hands: handResult.landmarks.map(xyz) };
      const body = pose?.detectForVideo(input, ts).landmarks[0];
      if (body) frame.pose = body.map((p) => [round(p.x), round(p.y), round(p.z), round(p.visibility ?? 1)]);
      const mesh = face?.detectForVideo(input, ts).faceLandmarks[0];
      if (mesh) frame.face = xyz(mesh);
      frames.push(frame);

      if (options.canvas) draw(options.canvas, input, handResult.landmarks);
      options.onProgress((i + 1) / total);
      // Devolve o controle à página para a barra de progresso andar.
      await new Promise((r) => setTimeout(r, 0));
    }
    return { width: video.videoWidth, height: video.videoHeight, frames };
  } finally {
    detectors.forEach((d) => d.close());
    video.removeAttribute("src");
    URL.revokeObjectURL(url);
  }
}
