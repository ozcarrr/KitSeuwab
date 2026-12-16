/**
 * Browser-side photo preparation, shared by the shopper's person photo (here)
 * and the seller's kit photos (lib/sell/prepare-garment.ts). Re-drawing through a canvas and
 * exporting a fresh JPEG drops every metadata block of the original file
 * (EXIF, GPS location, camera serials), so the shopper's location never
 * leaves the device. Orientation is applied while decoding, before the strip.
 */
import { tryOnError } from "./api";

const MIN_SHORT_SIDE = 400;
const MAX_LONG_SIDE = 1600;
const MAX_OUTPUT_BYTES = 4 * 1024 * 1024; // server/Clothsy upload limit
const MAX_INPUT_BYTES = 40 * 1024 * 1024; // guard against decoding absurd files on phones
const QUALITIES = [0.9, 0.8, 0.7];

interface Decoded {
  source: CanvasImageSource;
  width: number;
  height: number;
  release(): void;
}

/** Error codes the preparation can throw; callers may override their wording. */
export type PrepareErrorCode = "PHOTO_UNREADABLE" | "PHOTO_TOO_SMALL" | "IMAGE_TOO_LARGE" | "UNSUPPORTED_IMAGE";
/** Custom wording per code. `HEIC` replaces the "couldn't decode" text (usually an iPhone HEIC file). */
export type PrepareMessages = Partial<Record<PrepareErrorCode | "HEIC", string>>;

const HEIC_MESSAGE =
  "We couldn't read that photo (HEIC and some other formats aren't supported here). Please use a JPEG or PNG.";

/** Throws TryOnError objects: PHOTO_UNREADABLE, PHOTO_TOO_SMALL, IMAGE_TOO_LARGE, UNSUPPORTED_IMAGE. */
export function preparePersonPhoto(file: File): Promise<Blob> {
  return prepareImage(file);
}

/**
 * Orientation applied, EXIF/GPS stripped, ≤1600 px long side, JPEG ≤4 MB, short side ≥400 px.
 * `messages` only changes the wording of the thrown errors, never the pipeline.
 */
export async function prepareImage(file: File, messages: PrepareMessages = {}): Promise<Blob> {
  const fail = (code: PrepareErrorCode) => tryOnError(code, messages[code]);
  if (file.type && !file.type.startsWith("image/")) throw fail("UNSUPPORTED_IMAGE");
  if (file.size > MAX_INPUT_BYTES) throw fail("IMAGE_TOO_LARGE");

  const img = await decode(file, messages.HEIC ?? HEIC_MESSAGE);
  try {
    if (Math.min(img.width, img.height) < MIN_SHORT_SIDE) throw fail("PHOTO_TOO_SMALL");

    const scale = Math.min(1, MAX_LONG_SIDE / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw fail("PHOTO_UNREADABLE");
    // JPEG has no alpha: without a fill, transparent PNG areas turn black.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img.source, 0, 0, canvas.width, canvas.height);

    for (const quality of QUALITIES) {
      const blob = await toJpeg(canvas, quality, fail);
      if (blob.size <= MAX_OUTPUT_BYTES) return blob;
    }
    throw fail("IMAGE_TOO_LARGE");
  } finally {
    img.release();
  }
}

async function decode(file: File, unreadableMessage: string): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
    } catch {
      // Some browsers reject the options bag or certain formats here; the <img> path may still work.
    }
  }

  const url = URL.createObjectURL(file);
  const el = new Image();
  try {
    el.src = url;
    await el.decode(); // <img> applies EXIF orientation by default (CSS image-orientation: from-image)
  } catch {
    URL.revokeObjectURL(url);
    // Typically HEIC from iPhones in non-Safari browsers.
    throw tryOnError("PHOTO_UNREADABLE", unreadableMessage);
  }
  return { source: el, width: el.naturalWidth, height: el.naturalHeight, release: () => URL.revokeObjectURL(url) };
}

function toJpeg(
  canvas: HTMLCanvasElement,
  quality: number,
  fail: (code: PrepareErrorCode) => ReturnType<typeof tryOnError>,
): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(fail("PHOTO_UNREADABLE"))), "image/jpeg", quality),
  );
}
