import { ImageResponse } from "next/og";

export const alt =
  "KitSeuwab: vintage football kits, tried on with AI before you buy. Three drawn sticker cards of invented, fictional club kits.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PAPER = "#f3ead8";
const CARD = "#fffdf7";
const INK = "#1d2a33";
const INK_SOFT = "#4a5862";
const TEAL = "#1f6f78";
const STAMP = "#b23a30";
const MUSTARD = "#e0a526";

const JERSEY =
  "M24 13 L14 17 L9 28 L16 31 L19 26 L19 51 L45 51 L45 26 L48 31 L55 28 L50 17 L40 13 C38 17 35.5 18.5 32 18.5 C28.5 18.5 26 17 24 13 Z";

/** Invented kits only: plain colours and simple patterns, no crests, names or marks. */
const KITS = [
  { base: "#f7f5ef", accent: "#1f8a8a", pattern: "sash", tilt: -4, n: "001" },
  { base: "#b23a30", accent: "#f3ead8", pattern: "stripes", tilt: 2, n: "004" },
  { base: "#1d2a33", accent: "#e0a526", pattern: "band", tilt: -1, n: "007" },
] as const;

function Kit({ base, accent, pattern }: { base: string; accent: string; pattern: string }) {
  return (
    <svg width="190" height="190" viewBox="0 0 64 64">
      <defs>
        <clipPath id={`c-${pattern}`}>
          <path d={JERSEY} />
        </clipPath>
      </defs>
      <path d={JERSEY} fill={base} stroke={INK} strokeOpacity="0.25" strokeWidth="0.8" />
      <g clipPath={`url(#c-${pattern})`}>
        {pattern === "sash" && <path d="M19 41 L45 24 L45 31 L19 48 Z" fill={accent} />}
        {pattern === "stripes" && (
          <>
            <rect x="23" y="10" width="4" height="45" fill={accent} />
            <rect x="31" y="10" width="4" height="45" fill={accent} />
            <rect x="39" y="10" width="4" height="45" fill={accent} />
          </>
        )}
        {pattern === "band" && <rect x="5" y="30" width="56" height="7" fill={accent} />}
      </g>
    </svg>
  );
}

/** Site-wide social preview, generated at build time (no request-time data). */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: PAPER,
          backgroundImage: `radial-gradient(circle, rgba(29,42,51,0.07) 1.5px, transparent 1.5px)`,
          backgroundSize: "22px 22px",
          padding: "56px 64px",
          color: INK,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 560, justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 52, fontWeight: 700, letterSpacing: 2 }}>KITSEUWAB</span>
            <div
              style={{
                display: "flex",
                marginTop: 18,
                alignSelf: "flex-start",
                border: `3px solid ${STAMP}`,
                color: STAMP,
                borderRadius: 8,
                padding: "2px 12px",
                fontSize: 20,
                letterSpacing: 3,
                transform: "rotate(-3deg)",
              }}
            >
              SECOND LIFE FOR OLD KITS
            </div>
            <div style={{ display: "flex", flexDirection: "column", marginTop: 34, fontSize: 58, fontWeight: 700, lineHeight: 1.05 }}>
              <span>Vintage football kits.</span>
              <span style={{ color: TEAL }}>Try them on</span>
              <span>before you buy.</span>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 22, color: INK_SOFT, gap: 6 }}>
            <span>Peer-to-peer resale · free AI try-on on every kit</span>
            <span style={{ fontSize: 18 }}>All clubs shown are fictional. Try-ons are AI-generated previews.</span>
          </div>
        </div>

        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", position: "relative" }}>
          {KITS.map((k, i) => (
            <div
              key={k.n}
              style={{
                position: "absolute",
                left: 20 + i * 150,
                top: 40 + (i % 2) * 120,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                width: 230,
                padding: 16,
                background: CARD,
                borderRadius: 18,
                border: "2px dashed rgba(29,42,51,0.18)",
                boxShadow: "0 10px 24px -10px rgba(29,42,51,0.45)",
                transform: `rotate(${k.tilt}deg)`,
              }}
            >
              <div style={{ display: "flex", width: "100%", justifyContent: "space-between", fontSize: 18 }}>
                <span style={{ background: INK, color: PAPER, borderRadius: 6, padding: "1px 8px" }}>No. {k.n}</span>
              </div>
              <Kit base={k.base} accent={k.accent} pattern={k.pattern} />
            </div>
          ))}
          <div
            style={{
              position: "absolute",
              right: 0,
              bottom: 30,
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "rgba(29,42,51,0.92)",
              color: PAPER,
              borderRadius: 999,
              padding: "8px 18px",
              fontSize: 20,
              letterSpacing: 2,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 16 16">
              <path fill={MUSTARD} d="M8 0l1.6 4.8L14.4 6.4 9.6 8 8 12.8 6.4 8 1.6 6.4l4.8-1.6z" />
            </svg>
            AI-GENERATED PREVIEWS
          </div>
        </div>
      </div>
    ),
    size,
  );
}
