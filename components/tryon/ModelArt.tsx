/**
 * Neutral drawn stand-in for a demo model whose photo hasn't been added yet.
 * A plain full-length silhouette: no face, no identity.
 */
export function ModelArt({ variant = 0, className }: { variant?: number; className?: string }) {
  const tones = ["#4a5862", "#1f6f78", "#7d8a92"];
  const fill = tones[variant % tones.length];
  return (
    <svg viewBox="0 0 120 200" className={className} aria-hidden="true" focusable="false">
      <rect width="120" height="200" fill="#e8dcc2" />
      <circle cx="60" cy="34" r="17" fill={fill} />
      <path
        d="M34 62 Q60 52 86 62 L96 120 L86 122 L82 92 L80 140 L76 190 L64 190 L60 142 L56 190 L44 190 L40 140 L38 92 L34 122 L24 120 Z"
        fill={fill}
      />
      <path d="M0 192 H120" stroke="#1d2a33" strokeOpacity="0.15" strokeWidth="2" />
    </svg>
  );
}
