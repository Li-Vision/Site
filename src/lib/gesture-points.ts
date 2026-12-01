/*
 * Reconstrói os pontos da mão a partir das features GRAVADAS de uma amostra
 * (o vetor de `samples` / `samples_quarantine`), para desenhar o gesto.
 * Mesmo decodificador do app (App/lib/gesturePoints.ts).
 *
 *  - 42          estático "só mãos" antigo: 21 × (x, y) relativos à caixa.
 *  - 130 / 269   estático hands_v1 / holístico: 2 mãos × 65 (pulso absoluto
 *                x,y + 21 × (dx, dy, z)) [+ pose + rosto].
 *  - N × 130 / N × 269   dinâmico: N frames no mesmo layout.
 */

export type Point = { x: number; y: number };
export type GestureFrame = { hands: Point[][] };
export type DecodedGesture = { frames: GestureFrame[]; layout: "box" | "image" };

const HAND = 65;
const HOLISTIC = 269;
const HANDS = 130;
/** Largura/altura da imagem em pé usada na coleta (480/640), igual ao servidor. */
const ASPECT = 0.75;

function handFromBlock(block: number[]): Point[] | null {
  if (block.length < HAND || !block.some((v) => v !== 0)) return null;
  const [wx, wy] = block;
  const pts: Point[] = [];
  for (let i = 0; i < 21; i++) {
    const o = 2 + i * 3;
    pts.push({ x: (wx + block[o]) * ASPECT, y: wy + block[o + 1] });
  }
  return pts;
}

function frameFrom(vec: number[]): GestureFrame {
  const hands: Point[][] = [];
  for (let h = 0; h < 2; h++) {
    const hand = handFromBlock(vec.slice(h * HAND, (h + 1) * HAND));
    if (hand) hands.push(hand);
  }
  return { hands };
}

export function decodeGesture(features: unknown): DecodedGesture | null {
  if (!Array.isArray(features) || features.length === 0) return null;
  const vec = features.map(Number);
  if (vec.some((v) => !Number.isFinite(v))) return null;

  if (vec.length === 42) {
    const hand: Point[] = [];
    for (let i = 0; i < 21; i++) hand.push({ x: vec[i * 2], y: vec[i * 2 + 1] });
    return { frames: [{ hands: [hand] }], layout: "box" };
  }
  if (vec.length === HOLISTIC || vec.length === HANDS) {
    return { frames: [frameFrom(vec)], layout: "image" };
  }
  for (const size of [HOLISTIC, HANDS]) {
    if (vec.length % size === 0 && vec.length / size >= 2) {
      const frames: GestureFrame[] = [];
      for (let i = 0; i < vec.length; i += size) frames.push(frameFrom(vec.slice(i, i + size)));
      return { frames, layout: "image" };
    }
  }
  return null;
}

/** Enquadra todos os frames em `w × h`, mantendo proporção (movimento visível). */
export function fitMapper(g: DecodedGesture, w: number, h: number, pad = 0.12) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of g.frames)
    for (const hand of f.hands)
      for (const p of hand) {
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
      }
  if (!Number.isFinite(minX)) return { x: (v: number) => v * w, y: (v: number) => v * h };
  const sx = Math.max(maxX - minX, 1e-6);
  const sy = Math.max(maxY - minY, 1e-6);
  const scale = Math.min((w * (1 - 2 * pad)) / sx, (h * (1 - 2 * pad)) / sy);
  const ox = (w - sx * scale) / 2;
  const oy = (h - sy * scale) / 2;
  return { x: (v: number) => ox + (v - minX) * scale, y: (v: number) => oy + (v - minY) * scale };
}

export const BONES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17],
];
export const FINGERTIPS = new Set([4, 8, 12, 16, 20]);
