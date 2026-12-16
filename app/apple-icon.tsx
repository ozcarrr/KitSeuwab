import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon: the same invented jersey mark as app/icon.svg, on a solid square (iOS adds the rounding). */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#1f6f78" }}>
        <svg width="140" height="140" viewBox="0 0 64 64">
          <path
            d="M24 13 L14 17 L9 28 L16 31 L19 26 L19 51 L45 51 L45 26 L48 31 L55 28 L50 17 L40 13 C38 17 35.5 18.5 32 18.5 C28.5 18.5 26 17 24 13 Z"
            fill="#f3ead8"
          />
          <path d="M19 41 L45 24 L45 31 L19 48 Z" fill="#e0a526" />
        </svg>
      </div>
    ),
    size,
  );
}
