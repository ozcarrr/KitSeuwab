/**
 * Share card: draws a saved try-on onto a sticker-album card (canvas → PNG),
 * burns in a visible "AI-generated try-on" badge, and writes an XMP packet with
 * the IPTC AI source type into the PNG. Browser only. No dependencies.
 *
 * The card is a re-encode, so Clothsy's own XMP label (inside the original file)
 * does not carry over: that's why the badge and our own XMP are added here, and
 * why the locker keeps offering "Download original" next to it.
 */
import { IPTC_AI_SOURCE_TYPE, SHARE_CARD, type LockerItem } from "./types";

const PAPER = "#f3ead8";
const PAPER_DEEP = "#e8dcc2";
const CARD = "#fffdf7";
const INK = "#1d2a33";
const INK_SOFT = "#4a5862";
const INK_FAINT = "#58656e"; // = --color-ink-faint (WCAG AA on paper)
const MUSTARD = "#e0a526";

const RTL_LANGS = new Set(["ar", "he", "fa", "ur", "yi", "ps", "sd", "ug", "dv", "ckb"]);

/** Script-specific system fonts first, so Japanese gets Japanese glyphs (not Chinese) and so on. */
const LANG_FONTS: Record<string, string[]> = {
  ja: ["Noto Sans JP", "Noto Sans CJK JP", "Hiragino Sans", "Yu Gothic"],
  ko: ["Noto Sans KR", "Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic"],
  zh: ["Noto Sans SC", "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei"],
  ar: ["Noto Sans Arabic", "Noto Naskh Arabic", "Geeza Pro", "Segoe UI"],
  he: ["Noto Sans Hebrew", "Arial Hebrew", "Segoe UI"],
};
const FALLBACK_FONTS = [
  "Noto Sans",
  "Noto Sans JP",
  "Noto Sans KR",
  "Noto Sans Arabic",
  "Hiragino Sans",
  "Apple SD Gothic Neo",
  "Geeza Pro",
  "system-ui",
  "sans-serif",
];

export class ShareCardError extends Error {}

function cssVarFamily(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

const GENERIC = new Set(["system-ui", "sans-serif", "serif", "monospace", "ui-monospace"]);
const quote = (f: string) => (GENERIC.has(f) ? f : `"${f}"`);

function fontStack(languageTag: string): string {
  const base = languageTag.toLowerCase().split("-")[0];
  const families = [...(LANG_FONTS[base] ?? []), ...FALLBACK_FONTS];
  const sans = cssVarFamily("--font-geist-sans", "Geist");
  return [sans, ...[...new Set(families)].map(quote)].join(", ");
}

function loadImage(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  return img
    .decode()
    .then(() => img)
    .catch(() => {
      throw new ShareCardError("We couldn't read this image to make a card. You can still download the original.");
    })
    .finally(() => URL.revokeObjectURL(url));
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Largest font size (≤ max, ≥ min) at which `text` fits `maxWidth`. */
function fitFont(ctx: CanvasRenderingContext2D, text: string, weight: string, family: string, max: number, min: number, maxWidth: number) {
  let size = max;
  for (; size > min; size -= 2) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
  }
  ctx.font = `${weight} ${size}px ${family}`;
  return size;
}

/** Splits text into two lines near the middle: at a space when there is one, else between graphemes (CJK). */
function splitInTwo(text: string): [string, string] {
  const mid = text.length / 2;
  let best = -1;
  for (let i = text.indexOf(" "); i > 0; i = text.indexOf(" ", i + 1)) {
    if (best < 0 || Math.abs(i - mid) < Math.abs(best - mid)) best = i;
  }
  if (best > 0) return [text.slice(0, best), text.slice(best + 1)];
  const parts =
    typeof Intl.Segmenter === "function"
      ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)].map((s) => s.segment)
      : Array.from(text);
  const half = Math.ceil(parts.length / 2);
  return [parts.slice(0, half).join(""), parts.slice(half).join("")];
}

function sparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.32;
    ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
}

function setLang(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, tag: string) {
  canvas.setAttribute("lang", tag);
  const c = ctx as CanvasRenderingContext2D & { lang?: string };
  if ("lang" in c) c.lang = tag;
}

/** Renders the share card PNG (SHARE_CARD size) with a visible AI badge and AI XMP metadata. */
export async function renderShareCard(item: LockerItem, result: Blob): Promise<Blob> {
  const img = await loadImage(result);
  const { width: W, height: H } = SHARE_CARD;

  const display = cssVarFamily("--font-oswald", "Oswald") + ', "Arial Narrow", sans-serif';
  const mono = cssVarFamily("--font-geist-mono", "monospace") + ", ui-monospace, monospace";
  const nameFamily = fontStack(item.languageTag);
  const sans = fontStack("en");
  const rtl = RTL_LANGS.has(item.languageTag.toLowerCase().split("-")[0]);

  // Make sure web fonts (Oswald, Geist) and the glyphs we need are ready before drawing.
  try {
    await Promise.all([
      document.fonts.load(`700 56px ${display}`, "KITSEUWAB AI-GENERATED TRY-ON 0123456789"),
      document.fonts.load(`600 60px ${nameFamily}`, item.clubNameOriginal),
      document.fonts.load(`400 30px ${sans}`, "Preview made with AI"),
      document.fonts.load(`400 22px ${mono}`, "vintage kit exchange"),
    ]);
  } catch {
    // Missing fonts only change the look; system fallbacks still draw the text.
  }

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new ShareCardError("Your browser couldn't draw the card. You can still download the original.");

  // Album page with a faint dot grain.
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(29,42,51,0.05)";
  for (let y = 0; y < H; y += 22) for (let x = (y / 22) % 2 ? 11 : 0; x < W; x += 22) ctx.fillRect(x, y, 2, 2);

  // Wordmark.
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = INK;
  ctx.font = `700 54px ${display}`;
  ctx.textAlign = "left";
  ctx.fillText("KITSEUWAB", 64, 92);
  ctx.font = `400 22px ${mono}`;
  ctx.fillStyle = INK_FAINT;
  ctx.textAlign = "right";
  ctx.fillText("VINTAGE KIT EXCHANGE", W - 64, 88);

  // Sticker card with a perforated edge.
  const card = { x: 56, y: 124, w: W - 112, h: 1150 };
  ctx.save();
  ctx.shadowColor = "rgba(29,42,51,0.28)";
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = CARD;
  roundRect(ctx, card.x, card.y, card.w, card.h, 30);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.setLineDash([12, 9]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(29,42,51,0.16)";
  roundRect(ctx, card.x + 12, card.y + 12, card.w - 24, card.h - 24, 22);
  ctx.stroke();
  ctx.restore();

  // Result image: contain (never cropped), centred in the frame.
  const frame = { x: card.x + 36, y: card.y + 36, w: card.w - 72, h: 820 };
  ctx.save();
  roundRect(ctx, frame.x, frame.y, frame.w, frame.h, 20);
  ctx.fillStyle = PAPER_DEEP;
  ctx.fill();
  ctx.clip();
  const iw = img.naturalWidth || 768;
  const ih = img.naturalHeight || 1024;
  const scale = Math.min(frame.w / iw, frame.h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, frame.x + (frame.w - dw) / 2, frame.y + (frame.h - dh) / 2, dw, dh);
  ctx.restore();

  // The AI badge, burned into the pixels over the image.
  const badgeText = "AI-GENERATED TRY-ON";
  ctx.font = `700 40px ${display}`;
  const badgeW = ctx.measureText(badgeText).width + 128;
  const badge = { x: frame.x + 24, y: frame.y + frame.h - 24 - 84, w: badgeW, h: 84 };
  ctx.save();
  ctx.shadowColor = "rgba(29,42,51,0.35)";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "rgba(29,42,51,0.94)";
  roundRect(ctx, badge.x, badge.y, badge.w, badge.h, badge.h / 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = MUSTARD;
  sparkle(ctx, badge.x + 52, badge.y + badge.h / 2, 22);
  ctx.fillStyle = PAPER;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(badgeText, badge.x + 88, badge.y + badge.h / 2 + 2);

  // Club name in its original script (lang + direction for correct glyphs and RTL).
  const textW = card.w - 120;
  const cx = W / 2;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  setLang(canvas, ctx, item.languageTag);
  ctx.direction = rtl ? "rtl" : "ltr";
  const nameY = frame.y + frame.h + 92;
  let subY = frame.y + frame.h + 148;
  fitFont(ctx, item.clubNameOriginal, "600", nameFamily, 62, 40, textW);
  if (ctx.measureText(item.clubNameOriginal).width <= textW) {
    ctx.fillText(item.clubNameOriginal, cx, nameY, textW);
  } else {
    // Too long for one line even at 40 px: two lines instead of squeezing the glyphs.
    const lines = splitInTwo(item.clubNameOriginal);
    const wider = lines.reduce((a, b) => (ctx.measureText(b).width > ctx.measureText(a).width ? b : a));
    fitFont(ctx, wider, "600", nameFamily, 46, 28, textW);
    ctx.fillText(lines[0], cx, nameY - 24, textW);
    ctx.fillText(lines[1], cx, nameY + 32, textW);
    subY += 34;
  }

  setLang(canvas, ctx, "en");
  ctx.direction = "ltr";
  const sub = [item.clubNameLatin, item.year].filter(Boolean).join(" · ");
  if (sub) {
    ctx.fillStyle = INK_SOFT;
    fitFont(ctx, sub, "400", sans, 34, 20, textW);
    ctx.fillText(sub, cx, subY, textW);
  }

  ctx.fillStyle = INK_FAINT;
  fitFont(ctx, "Preview made with AI. Not a photo of the real kit being worn.", "400", sans, 25, 18, textW);
  ctx.fillText("Preview made with AI. Not a photo of the real kit being worn.", cx, card.y + card.h - 48, textW);

  ctx.font = `400 22px ${mono}`;
  ctx.fillStyle = INK_SOFT;
  ctx.fillText("Try vintage kits on before you buy · KitSeuwab", cx, H - 30);

  const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!png) throw new ShareCardError("Your browser couldn't make the card image. You can still download the original.");
  const withXmp = insertXmpIntoPng(new Uint8Array(await png.arrayBuffer()), buildAiXmp());
  return new Blob([withXmp as BlobPart], { type: "image/png" });
}

// ---------------------------------------------------------------------------
// XMP in PNG (XMP spec part 3: iTXt chunk, keyword "XML:com.adobe.xmp", uncompressed)
// ---------------------------------------------------------------------------

export function buildAiXmp(): string {
  return [
    '<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>',
    '<x:xmpmeta xmlns:x="adobe:ns:meta/">',
    ' <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">',
    '  <rdf:Description rdf:about=""',
    '    xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/"',
    '    xmlns:dc="http://purl.org/dc/elements/1.1/"',
    '    xmlns:xmp="http://ns.adobe.com/xap/1.0/">',
    `   <Iptc4xmpExt:DigitalSourceType>${IPTC_AI_SOURCE_TYPE}</Iptc4xmpExt:DigitalSourceType>`,
    "   <dc:description>",
    "    <rdf:Alt>",
    '     <rdf:li xml:lang="x-default">AI-generated virtual try-on preview</rdf:li>',
    "    </rdf:Alt>",
    "   </dc:description>",
    "   <xmp:CreatorTool>KitSeuwab share card</xmp:CreatorTool>",
    "  </rdf:Description>",
    " </rdf:RDF>",
    "</x:xmpmeta>",
    '<?xpacket end="r"?>',
  ].join("\n");
}

let crcTable: Uint32Array | null = null;
function crc32(bytes: Uint8Array): number {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Returns a copy of `png` with an iTXt XMP chunk right after IHDR (correct CRC-32). */
export function insertXmpIntoPng(png: Uint8Array, xmp: string): Uint8Array {
  if (png.length < 33 || !PNG_SIGNATURE.every((b, i) => png[i] === b)) throw new Error("Not a PNG file.");
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const ihdrLen = view.getUint32(8);
  const ihdrType = String.fromCharCode(png[12], png[13], png[14], png[15]);
  if (ihdrType !== "IHDR") throw new Error("PNG has no IHDR chunk first.");
  const insertAt = 8 + 12 + ihdrLen; // signature + IHDR (length, type, data, crc)

  const enc = new TextEncoder();
  const keyword = enc.encode("XML:com.adobe.xmp");
  const text = enc.encode(xmp);
  // keyword \0 | compression flag 0 | method 0 | language tag "" \0 | translated keyword "" \0 | text
  const data = new Uint8Array(keyword.length + 5 + text.length);
  data.set(keyword, 0);
  let o = keyword.length;
  data[o++] = 0; // keyword terminator
  data[o++] = 0; // uncompressed
  data[o++] = 0; // compression method
  data[o++] = 0; // empty language tag
  data[o++] = 0; // empty translated keyword
  data.set(text, o);

  const chunk = new Uint8Array(12 + data.length);
  const cv = new DataView(chunk.buffer);
  cv.setUint32(0, data.length);
  chunk.set(enc.encode("iTXt"), 4);
  chunk.set(data, 8);
  cv.setUint32(8 + data.length, crc32(chunk.subarray(4, 8 + data.length)));

  const out = new Uint8Array(png.length + chunk.length);
  out.set(png.subarray(0, insertAt), 0);
  out.set(chunk, insertAt);
  out.set(png.subarray(insertAt), insertAt + chunk.length);
  return out;
}

// ---------------------------------------------------------------------------
// Share / download
// ---------------------------------------------------------------------------

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Native share sheet with the file when the browser supports it, else a plain download. */
export async function shareOrDownload(blob: Blob, filename: string, text: string): Promise<"shared" | "downloaded" | "cancelled"> {
  const file = new File([blob], filename, { type: blob.type || "image/png" });
  if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text });
      return "shared";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
      // NotAllowedError etc.: fall through to a download.
    }
  }
  downloadBlob(blob, filename);
  return "downloaded";
}
