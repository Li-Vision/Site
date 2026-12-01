"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { BONES, FINGERTIPS, decodeGesture, fitMapper } from "@/lib/gesture-points";

type Props = {
  features: unknown;
  size?: number;
  accent?: string;
  /** Anima sequências dinâmicas (em grades grandes, deixe só no hover). */
  autoplay?: boolean;
  caption?: string;
};

const HAND_COLORS = ["#00e5ff", "#b388ff"];
const FRAME_MS = 90;

/** Amostra gravada desenhada como esqueleto da mão (SVG). Dinâmicas animam com o rastro do pulso. */
function HandSkeletonBase({ features, size = 160, accent = "#00e5ff", autoplay = true, caption }: Props) {
  const gesture = useMemo(() => decodeGesture(features), [features]);
  const map = useMemo(() => (gesture ? fitMapper(gesture, size, size) : null), [gesture, size]);
  const total = gesture?.frames.length ?? 0;
  const [frame, setFrame] = useState(0);
  const [hover, setHover] = useState(false);
  const playing = total > 1 && (autoplay || hover);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setFrame((f) => (f + 1) % total), FRAME_MS);
    return () => clearInterval(id);
  }, [playing, total]);

  const box = "relative shrink-0 overflow-hidden rounded-lg bg-bg-alt";
  if (!gesture || !map) {
    return (
      <div className={`${box} flex items-center justify-center text-center text-xs text-subtle`} style={{ width: size, height: size, border: "1px solid #333" }}>
        {features ? "Sem mão para desenhar" : "Sem exemplo"}
      </div>
    );
  }

  const current = gesture.frames[Math.min(frame, total - 1)];
  const trail = total > 1 ? gesture.frames.slice(0, frame + 1).map((f) => f.hands[0]?.[0]).filter(Boolean) : [];
  const r = Math.max(1.6, size / 70);

  return (
    <div
      className={box}
      style={{ width: size, height: size, border: `1px solid ${accent}55` }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => {
        setHover(false);
        if (!autoplay) setFrame(0);
      }}
    >
      <svg width={size} height={size} role="img" aria-label={caption ? `Gesto: ${caption}` : "Gesto gravado"}>
        {trail.map((p, i) => (
          <circle key={`t${i}`} cx={map.x(p!.x)} cy={map.y(p!.y)} r={r * 0.7} fill="rgba(255,107,107,0.45)" />
        ))}
        {current.hands.map((hand, h) => {
          const color = HAND_COLORS[h % HAND_COLORS.length];
          return (
            <g key={h}>
              {BONES.map(([a, b], i) => (
                <line key={i} x1={map.x(hand[a].x)} y1={map.y(hand[a].y)} x2={map.x(hand[b].x)} y2={map.y(hand[b].y)}
                  stroke={color} strokeOpacity={0.55} strokeWidth={Math.max(1, size / 110)} strokeLinecap="round" />
              ))}
              {hand.map((p, i) => (
                <circle key={i} cx={map.x(p.x)} cy={map.y(p.y)}
                  r={i === 0 || FINGERTIPS.has(i) ? r * 1.4 : r}
                  fill={i === 0 ? "#ff6b6b" : FINGERTIPS.has(i) ? color : "rgba(255,255,255,0.8)"} />
              ))}
            </g>
          );
        })}
      </svg>
      {caption && (
        <span className="absolute left-1.5 top-1 text-[11px] font-bold" style={{ color: accent }}>{caption}</span>
      )}
      {total > 1 && (
        <span className="absolute bottom-1 right-1.5 text-[10px] text-subtle">{frame + 1}/{total}</span>
      )}
      {gesture.layout === "box" && (
        <span className="absolute bottom-1 left-1.5 text-[9px] text-subtle">proporção aprox.</span>
      )}
    </div>
  );
}

export const HandSkeleton = memo(HandSkeletonBase);
