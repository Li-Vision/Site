/**
 * Cabeça do robô do Android (o ícone usado para indicar download de app
 * Android), desenhada em SVG: sem arquivo extra e nítida em qualquer tamanho.
 * Verde oficial do Android (#3DDC84); os olhos usam a cor de fundo do site.
 */
export function AndroidIcon({
  size = 24,
  className = "",
  color = "#3DDC84",
  eyes = "#10141a",
}: {
  size?: number;
  className?: string;
  /** Cor do robô. Sobre fundo ciano, use um tom escuro: o verde some. */
  color?: string;
  /** Cor dos olhos: a do fundo onde o ícone está. */
  eyes?: string;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={className}>
      {/* cabeça: semicírculo */}
      <path d="M3.2 17.6a8.8 8.8 0 0 1 17.6 0z" fill={color} />
      {/* antenas */}
      <path d="M7.7 8.1 6.1 5.2M16.3 8.1l1.6-2.9" stroke={color} strokeWidth="1.5" strokeLinecap="round" fill="none" />
      {/* olhos */}
      <circle cx="8.9" cy="13.6" r="1.05" fill={eyes} />
      <circle cx="15.1" cy="13.6" r="1.05" fill={eyes} />
    </svg>
  );
}
