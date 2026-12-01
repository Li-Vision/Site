/* Níveis de contribuidor por amostras doadas — os mesmos do app (App/constants/levels.ts). */
export const CONTRIBUTOR_LEVELS = [
  { min: 20000, title: "Campeão", color: "#E91E63" },
  { min: 10000, title: "Lenda", color: "#9C27B0" },
  { min: 5000, title: "Especialista", color: "#3F51B5" },
  { min: 1001, title: "Perito", color: "#FF5722" },
  { min: 501, title: "Mestre", color: "#ffdf00" },
  { min: 101, title: "Fluente", color: "#00e5ff" },
  { min: 11, title: "Aprendiz", color: "#4caf50" },
  { min: 0, title: "Iniciante", color: "#888888" },
];

export function levelFor(samples: number) {
  return CONTRIBUTOR_LEVELS.find((l) => samples >= l.min) ?? CONTRIBUTOR_LEVELS.at(-1)!;
}
