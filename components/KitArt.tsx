import type { KitArt as Art } from "@/lib/listings";

const SHORT =
  "M70 22 L48 30 L16 54 L34 92 L56 80 L56 188 L144 188 L144 80 L166 92 L184 54 L152 30 L130 22 Q100 44 70 22 Z";
const LONG =
  "M70 22 L48 30 L28 50 L12 160 L36 164 L56 86 L56 188 L144 188 L144 86 L164 164 L188 160 L172 50 L152 30 L130 22 Q100 44 70 22 Z";

/**
 * A drawn front view of a fictional kit, used until a real product photo
 * exists. Every crest is an invented geometric shape with no text.
 */
export function KitArt({ art, uid, className }: { art: Art; uid: string; className?: string }) {
  const clip = `kit-clip-${uid}`;
  const shape = art.sleeves === "long" ? LONG : SHORT;
  const { base, accent } = art;

  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label="Illustration of the kit" focusable="false">
      <defs>
        <clipPath id={clip}>
          <path d={shape} />
        </clipPath>
      </defs>
      <path d={shape} fill={base} />
      <g clipPath={`url(#${clip})`}>
        <Pattern art={art} />
      </g>
      {/* Collar */}
      <path d="M70 22 Q100 44 130 22" fill="none" stroke={art.pattern === "plain" || art.pattern === "ringer" ? accent : "#1d2a33"} strokeWidth="6" strokeLinecap="round" />
      {/* Invented crest: shield with a chevron, no text */}
      <g transform="translate(116 62)">
        <path d="M0 0 H18 V10 Q18 20 9 24 Q0 20 0 10 Z" fill={accent} stroke="#1d2a33" strokeWidth="1.5" />
        <path d="M3 8 L9 14 L15 8" fill="none" stroke={base} strokeWidth="2.5" />
      </g>
      <path d={shape} fill="none" stroke="#1d2a33" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

function Pattern({ art }: { art: Art }) {
  const { accent } = art;
  switch (art.pattern) {
    case "sash":
      return <path d="M40 10 L80 10 L170 200 L130 200 Z" fill={accent} />;
    case "stripes":
      return (
        <g fill={accent}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={20 + i * 30} y="0" width="14" height="200" />
          ))}
        </g>
      );
    case "pinstripes":
      return (
        <g fill={accent} opacity="0.85">
          {Array.from({ length: 16 }, (_, i) => (
            <rect key={i} x={8 + i * 12} y="0" width="2" height="200" />
          ))}
        </g>
      );
    case "band":
      return <rect x="0" y="70" width="200" height="30" fill={accent} />;
    case "panels":
      return (
        <g fill={accent}>
          <path d="M0 0 H80 L60 70 L0 90 Z" />
          <path d="M200 0 H120 L140 70 L200 90 Z" />
        </g>
      );
    case "geo":
      return (
        <g fill={accent} opacity="0.95">
          <path d="M60 110 L90 80 L100 125 Z" />
          <path d="M110 140 L150 120 L135 170 Z" />
          <path d="M65 160 L85 150 L80 185 Z" />
          <path d="M120 90 L140 100 L118 108 Z" />
          <circle cx="80" cy="130" r="6" />
          <circle cx="128" cy="150" r="4" />
        </g>
      );
    case "ringer":
      // Contrast cuffs; the collar is drawn in the accent colour by KitArt.
      return (
        <g fill={accent}>
          <path d="M16 54 L34 92 L44 87 L26 49 Z" />
          <path d="M184 54 L166 92 L156 87 L174 49 Z" />
        </g>
      );
    case "plain":
      return null;
  }
}
