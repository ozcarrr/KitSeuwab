#!/usr/bin/env node
/**
 * Validates the demo-mode manifest (data/demo-results.json). Read-only, no dependencies,
 * never calls Clothsy. Contract: lib/demo/types.ts.
 *
 * Errors (exit 1): bad JSON or fields, unknown listing or model id, duplicate pair, a file that
 * is missing, outside /public/demo, over 4.4 MB, or whose bytes don't match its content type.
 * Warning only: the IPTC "compositeWithTrainedAlgorithmicMedia" XMP AI label isn't in the file.
 *
 * Usage: npm run check:demo
 */
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MAX_BYTES = 4_400_000; // same cap as the result relay in lib/clothsy.ts (Vercel body limit)
const TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MARKER = "compositeWithTrainedAlgorithmicMedia";
const FIELDS = ["listingId", "modelId", "image", "contentType", "tryOnId", "generatedAt"];

const errors = [];
const warnings = [];

function sniff(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.length >= 12 && buf.toString("latin1", 0, 4) === "RIFF" && buf.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return null;
}

let manifest;
try {
  manifest = JSON.parse(readFileSync(path.join(root, "data/demo-results.json"), "utf8"));
} catch (e) {
  console.error(`✗ data/demo-results.json can't be read as JSON: ${e.message}`);
  process.exit(1);
}
if (!Array.isArray(manifest)) {
  console.error("✗ data/demo-results.json must be a JSON array.");
  process.exit(1);
}

const listingIds = new Set(JSON.parse(readFileSync(path.join(root, "data/listings.json"), "utf8")).map((l) => l.id));
// lib/demo-models.ts is TypeScript: read the ids from its source.
const modelIds = new Set(
  [...readFileSync(path.join(root, "lib/demo-models.ts"), "utf8").matchAll(/\bid:\s*"([^"]+)"/g)].map((m) => m[1]),
);

const seen = new Set();
manifest.forEach((entry, i) => {
  const at = `#${i}`;
  const errorsBefore = errors.length;
  if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
    errors.push(`${at}: not an object`);
    return;
  }
  const missing = FIELDS.filter((k) => typeof entry[k] !== "string" || !entry[k].trim());
  if (missing.length) {
    errors.push(`${at}: missing or empty ${missing.join(", ")}`);
    return;
  }
  const label = `${at} ${entry.listingId} × ${entry.modelId}`;
  if (!listingIds.has(entry.listingId)) errors.push(`${label}: unknown seed listing id`);
  if (!modelIds.has(entry.modelId)) errors.push(`${label}: unknown demo model id`);
  const pair = `${entry.listingId}|${entry.modelId}`;
  if (seen.has(pair)) errors.push(`${label}: duplicate listing and model pair`);
  seen.add(pair);
  if (Number.isNaN(Date.parse(entry.generatedAt))) errors.push(`${label}: generatedAt isn't a date`);
  if (!TYPES.has(entry.contentType)) errors.push(`${label}: contentType must be one of ${[...TYPES].join(", ")}`);

  // A plain file name with an image extension: no "..", no sub-folders, so it can never point at a directory.
  if (!/^\/demo\/[\w-][\w.-]*\.(jpe?g|png|webp)$/i.test(entry.image) || entry.image.includes("..")) {
    errors.push(`${label}: image must be a plain file name under /demo/, got ${entry.image}`);
    return;
  }
  const file = path.join(root, "public", entry.image);
  let size;
  try {
    size = statSync(file).size;
  } catch {
    errors.push(`${label}: file not found: public${entry.image}`);
    return;
  }
  if (size === 0) errors.push(`${label}: file is empty`);
  if (size > MAX_BYTES) errors.push(`${label}: ${(size / 1e6).toFixed(2)} MB is over the 4.4 MB limit`);
  const buf = readFileSync(file);
  const actual = sniff(buf);
  if (actual !== entry.contentType) errors.push(`${label}: bytes look like ${actual ?? "an unknown format"}, not ${entry.contentType}`);
  const hasMarker = buf.toString("latin1").includes(MARKER);
  if (!hasMarker) warnings.push(`${label}: no IPTC AI-label XMP marker found (was the file re-encoded?)`);
  console.log(`${errors.length > errorsBefore ? "✗" : hasMarker ? "✓" : "!"} ${label}: ${(size / 1024).toFixed(0)} KB ${actual ?? "?"}, AI label ${hasMarker ? "present (xmp-verified)" : "NOT found"}`);
});

if (manifest.length === 0) console.log("Manifest is empty: demo mode shows its 'no pre-generated try-ons yet' banner. OK.");
for (const w of warnings) console.warn(`! warning ${w}`);
for (const e of errors) console.error(`✗ ${e}`);
console.log(`${manifest.length} entr${manifest.length === 1 ? "y" : "ies"}, ${errors.length} error(s), ${warnings.length} warning(s).`);
process.exit(errors.length ? 1 : 0);
