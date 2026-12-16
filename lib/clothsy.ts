/**
 * The only module that talks to Clothsy AI. Every route goes through here, so
 * mock mode, the credit budget, the ledger, dedupe and error mapping live in
 * one place.
 *
 * Statelessness note: Vercel functions keep no shared state, and we have no
 * database. The in-memory maps below (dedupe, status memo, instance counter)
 * are best-effort per warm instance. The hard guarantees come from the
 * Clothsy side: per-click idempotency keys (never double-charge) and the live
 * `account.credits()` check against CREDIT_FLOOR (never dip into the reserve).
 */
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { appendFile, readFile } from "node:fs/promises";
import path from "node:path";
import {
  AuthenticationError,
  Clothsy,
  ClothsyError,
  ConnectionError,
  InsufficientCreditsError,
  MAX_IMAGE_BYTES,
  RateLimitError,
  ServerError,
  TryOnFailedError,
  TryOnTimeoutError,
  ValidationError,
  friendlyMessage,
  type ImageSource,
  type TryOn,
} from "clothsy-ai";

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

function intEnv(name: string, fallback: number): number {
  const n = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function getConfig() {
  return {
    /** Mock unless explicitly "false". */
    mock: process.env.MOCK_MODE !== "false",
    /** Live try-on starts allowed per warm server instance. 0 = live off. */
    maxLiveTryons: intEnv("MAX_LIVE_TRYONS", 0),
    /** Refuse live starts when account credits are at or below this. */
    creditFloor: intEnv("CREDIT_FLOOR", 5),
    /** Public HTTPS origin used to hand static garment/model images to Clothsy by URL. */
    publicBaseUrl: publicBaseUrl(),
  };
}

/**
 * PUBLIC_BASE_URL if set. Otherwise, on Vercel, the project's production domain (public under
 * Standard Deployment Protection): Vercel doesn't bundle /public into functions, so the local
 * "read from /public and upload" fallback only works in `next dev` / `next start`.
 */
function publicBaseUrl(): string {
  const explicit = (process.env.PUBLIC_BASE_URL ?? "").trim().replace(/\/+$/, "");
  if (explicit) return explicit;
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return process.env.VERCEL && vercelProd ? `https://${vercelProd}` : "";
}

/** One credit per successful try-on; failed ones are refunded by Clothsy. */
export const COST_PER_TRYON = 1;

/** Vercel caps response bodies at 4.5 MB; stay under it when relaying images. */
const MAX_RELAY_BYTES = 4_400_000;

/** Request handlers must finish in <10 s: short per-request timeout, one retry. */
let client: Clothsy | null = null;
function getClient(): Clothsy {
  client ??= new Clothsy({ timeoutMs: 7_000, maxRetries: 1 });
  return client;
}

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

/** Our own refusals, before any credit could be spent. */
export class GuardError extends Error {
  constructor(
    public code:
      | "CONSENT_REQUIRED"
      | "INVALID_REQUEST"
      | "IMAGE_TOO_LARGE"
      | "UNSUPPORTED_IMAGE"
      | "LIVE_DISABLED"
      | "BUDGET_RESERVED"
      | "NOT_FOUND",
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

export interface ApiErrorBody {
  error: { code: string; message: string; retryAfter?: number };
}

const PERSON_PHOTO_HINT =
  "We couldn't use that photo. Use a clear, well-lit photo of exactly one adult, face visible, ideally full-length and facing the camera.";
const GARMENT_HINT =
  "This kit can't be tried on right now. The seller's photo didn't work for a try-on. Please try another kit.";

/** Map any error to an HTTP status and a shopper-safe JSON body. Never leaks keys or stacks. */
export function toApiError(err: unknown): { status: number; body: ApiErrorBody; headers?: HeadersInit } {
  const body = (code: string, message: string, retryAfter?: number): ApiErrorBody => ({
    error: { code, message, ...(retryAfter !== undefined ? { retryAfter } : {}) },
  });

  if (err instanceof GuardError) {
    return { status: err.status, body: body(err.code, err.message) };
  }
  if (err instanceof RateLimitError) {
    const retryAfter = err.retryAfter ?? 10;
    return {
      status: 429,
      body: body(
        "RATE_LIMITED",
        retryAfter < 60 ? "Lots of try-ons right now. Please try again in a few seconds." : friendlyMessage(err),
        retryAfter,
      ),
      headers: { "Retry-After": String(retryAfter) },
    };
  }
  if (err instanceof InsufficientCreditsError) {
    return { status: 402, body: body("INSUFFICIENT_CREDITS", "Try-ons are used up for today. Please come back tomorrow.") };
  }
  if (err instanceof ValidationError) {
    const message =
      err.code === "PERSON_PHOTO_REJECTED" ? PERSON_PHOTO_HINT
      : err.code === "GARMENT_REJECTED" ? GARMENT_HINT
      : friendlyMessage(err);
    return { status: err.status ?? 400, body: body(err.code, message) };
  }
  if (err instanceof AuthenticationError) {
    // Our misconfiguration, not the shopper's problem. Don't say more.
    console.error("[clothsy] authentication failed: check CLOTHSY_API_KEY");
    return { status: 503, body: body("UNAVAILABLE", "Try-on is temporarily unavailable.") };
  }
  if (err instanceof ServerError) {
    return { status: 502, body: body(err.code || "UPSTREAM_ERROR", friendlyMessage(err)) };
  }
  if (err instanceof ConnectionError) {
    return { status: 504, body: body("CONNECTION_ERROR", friendlyMessage(err)) };
  }
  if (err instanceof TryOnFailedError || err instanceof TryOnTimeoutError) {
    return { status: 422, body: body(err.code, friendlyMessage(err)) };
  }
  if (err instanceof ClothsyError) {
    return { status: err.status ?? 500, body: body(err.code, friendlyMessage(err)) };
  }
  console.error("[clothsy] unexpected error", err);
  return { status: 500, body: body("INTERNAL_ERROR", "Something went wrong. Please try again.") };
}

// ---------------------------------------------------------------------------
// Ledger: every live, credit-relevant call is logged
// ---------------------------------------------------------------------------

export interface LedgerEntry {
  at: string;
  event: "create" | "dedupe_hit" | "success" | "failed_refunded" | "refused";
  tryOnId?: string;
  idempotencyKey?: string;
  creditsBefore?: number | null;
  note?: string;
}

const LEDGER_FILE = path.join(process.cwd(), ".ledger.local.jsonl");

async function ledger(entry: Omit<LedgerEntry, "at">) {
  const full: LedgerEntry = { at: new Date().toISOString(), ...entry };
  // Vercel logs keep this in production; copy entries into RUNNING.md.
  console.info("[clothsy-ledger]", JSON.stringify(full));
  if (process.env.NODE_ENV === "development") {
    await appendFile(LEDGER_FILE, JSON.stringify(full) + "\n").catch(() => {});
  }
}

// ---------------------------------------------------------------------------
// Budget guard
// ---------------------------------------------------------------------------

let liveStartsThisInstance = 0;
let creditsMemo: { value: number; at: number } | null = null;
const CREDITS_TTL_MS = 15_000;

async function remainingCredits(fresh = false): Promise<number> {
  if (!fresh && creditsMemo && Date.now() - creditsMemo.at < CREDITS_TTL_MS) return creditsMemo.value;
  const value = await getClient().account.credits();
  creditsMemo = { value, at: Date.now() };
  return value;
}

export interface BudgetStatus {
  mode: "mock" | "live";
  liveEnabled: boolean;
  /** Remaining account credits, or null in mock mode (no API call made). */
  credits: number | null;
  creditFloor: number;
  /** Credits a shopper can still spend before the reserve floor. */
  spendable: number | null;
  liveStartsLeftThisInstance: number;
  costPerTryOn: number;
  reason?: string;
}

export async function getBudgetStatus(): Promise<BudgetStatus> {
  const cfg = getConfig();
  const base = {
    creditFloor: cfg.creditFloor,
    liveStartsLeftThisInstance: Math.max(0, cfg.maxLiveTryons - liveStartsThisInstance),
    costPerTryOn: COST_PER_TRYON,
  };
  if (cfg.mock) {
    return { ...base, mode: "mock", liveEnabled: false, credits: null, spendable: null, reason: "Mock mode: no credits are used." };
  }
  const credits = await remainingCredits();
  const spendable = Math.max(0, credits - cfg.creditFloor);
  const liveEnabled = spendable >= COST_PER_TRYON && base.liveStartsLeftThisInstance > 0;
  return {
    ...base,
    mode: "live",
    liveEnabled,
    credits,
    spendable,
    reason: liveEnabled ? undefined : spendable < COST_PER_TRYON ? "Credit reserve reached." : "Live try-on cap reached.",
  };
}

/** Throws GuardError unless a live start is allowed right now. Checks credits fresh. */
async function assertLiveBudget(): Promise<number> {
  const cfg = getConfig();
  if (cfg.maxLiveTryons - liveStartsThisInstance <= 0) {
    await ledger({ event: "refused", note: "MAX_LIVE_TRYONS reached" });
    throw new GuardError("LIVE_DISABLED", "Try-ons are paused right now. Please come back a little later.", 503);
  }
  const credits = await remainingCredits(true);
  if (credits - COST_PER_TRYON < cfg.creditFloor) {
    await ledger({ event: "refused", creditsBefore: credits, note: `credit floor ${cfg.creditFloor}` });
    throw new GuardError("BUDGET_RESERVED", "Try-ons are used up for today. Please come back tomorrow.", 402);
  }
  return credits;
}

// ---------------------------------------------------------------------------
// Images
// ---------------------------------------------------------------------------

export type ImageType = "image/jpeg" | "image/png";

/** Sniff magic bytes; the browser-provided MIME type is not trusted. */
export function sniffImageType(bytes: Uint8Array): ImageType | null {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (
    bytes.length > 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) return "image/png";
  return null;
}

export function assertUsableImage(bytes: Uint8Array, what: "photo" | "kit photo"): ImageType {
  if (bytes.byteLength > MAX_IMAGE_BYTES) {
    throw new GuardError("IMAGE_TOO_LARGE", `That ${what} is over 4 MB. Please use a smaller image.`, 413);
  }
  const type = sniffImageType(bytes);
  if (!type) throw new GuardError("UNSUPPORTED_IMAGE", `That ${what} must be a JPEG or PNG.`, 415);
  return type;
}

function sha256(...parts: (string | Uint8Array)[]): string {
  const h = createHash("sha256");
  for (const p of parts) h.update(p);
  return h.digest("hex");
}

/** A person or garment as the route received it. */
export type ImageInput =
  | { kind: "bytes"; bytes: Uint8Array; filename: string }
  | { kind: "static"; publicPath: string }; // a file under /public, e.g. seed garments and demo models

function refFor(input: ImageInput): string {
  return input.kind === "bytes" ? `sha256:${sha256(input.bytes)}` : `static:${input.publicPath}`;
}

/**
 * Turn an input into a Clothsy image source. Uploads are free and skip the
 * URL rules, so user bytes are always uploaded. Static files go by URL when a
 * public HTTPS origin is configured (production), else they are read from
 * disk and uploaded (local dev, where Clothsy can't reach localhost).
 */
async function toImageSource(input: ImageInput): Promise<ImageSource> {
  const clothsy = getClient();
  if (input.kind === "bytes") {
    const contentType = assertUsableImage(input.bytes, "photo");
    const { id } = await clothsy.images.upload(input.bytes, { filename: input.filename, contentType });
    return { imageId: id };
  }
  const { publicBaseUrl } = getConfig();
  if (publicBaseUrl.startsWith("https://")) return { url: publicBaseUrl + input.publicPath };
  const bytes = new Uint8Array(await readFile(path.join(process.cwd(), "public", input.publicPath)));
  const contentType = assertUsableImage(bytes, "kit photo");
  const { id } = await clothsy.images.upload(bytes, { filename: path.basename(input.publicPath), contentType });
  return { imageId: id };
}

// ---------------------------------------------------------------------------
// Dedupe: same person bytes + same garment → reuse the earlier try-on
// ---------------------------------------------------------------------------

const DEDUPE_TTL_MS = 23 * 60 * 60 * 1000; // resultUrl lives 24 h; keep a margin
const dedupe = new Map<string, { tryOnId: string; expires: number }>();

function dedupeGet(key: string): string | null {
  const hit = dedupe.get(key);
  if (!hit) return null;
  if (hit.expires < Date.now()) {
    dedupe.delete(key);
    return null;
  }
  return hit.tryOnId;
}

function dedupeForget(tryOnId: string) {
  for (const [k, v] of dedupe) if (v.tryOnId === tryOnId) dedupe.delete(k);
}

// ---------------------------------------------------------------------------
// Start a try-on
// ---------------------------------------------------------------------------

const IDEMPOTENCY_RE = /^[A-Za-z0-9_-]{8,100}$/; // prefixed with "ks_" below, stays ≤128
export const MOCK_SCENARIOS = [
  "success",
  "slow",
  "failed",
  "stuck",
  "person_rejected",
  "garment_rejected",
  "rate_limited",
  "no_credits",
] as const;
export type MockScenario = (typeof MOCK_SCENARIOS)[number];

export interface StartTryOnInput {
  person: ImageInput;
  garment: ImageInput;
  /** Placement hint, trimmed to 120 chars. */
  title: string;
  /** Caller must have collected consent; we refuse anything but literal true. */
  consent: boolean;
  /** One per shopper click, from the browser. Retries of the same click reuse it. */
  clickId: string;
  mockScenario?: MockScenario;
}

export interface StartTryOnResult {
  jobId: string;
  mode: "mock" | "live";
  /** True when an earlier try-on with the same photo and kit was reused: no credit spent. */
  deduped: boolean;
}

export async function startTryOn(input: StartTryOnInput): Promise<StartTryOnResult> {
  if (input.consent !== true) {
    throw new GuardError("CONSENT_REQUIRED", "Please confirm consent before trying on.", 403);
  }
  if (!IDEMPOTENCY_RE.test(input.clickId)) {
    throw new GuardError("INVALID_REQUEST", "Missing or malformed click id.", 400);
  }
  // Validate bytes early, before any network call.
  if (input.person.kind === "bytes") assertUsableImage(input.person.bytes, "photo");
  if (input.garment.kind === "bytes") assertUsableImage(input.garment.bytes, "kit photo");

  const cfg = getConfig();
  if (cfg.mock) return mockStart(input.mockScenario ?? "success");

  const dedupeKey = sha256(refFor(input.person), "|", refFor(input.garment));
  const existing = dedupeGet(dedupeKey);
  if (existing) {
    await ledger({ event: "dedupe_hit", tryOnId: existing, note: "no credit spent" });
    return { jobId: existing, mode: "live", deduped: true };
  }

  const creditsBefore = await assertLiveBudget();
  const [person, garment] = await Promise.all([toImageSource(input.person), toImageSource(input.garment)]);
  const idempotencyKey = `ks_${input.clickId}`;

  const created = await getClient().tryons.create({
    person,
    garment,
    title: input.title.trim().slice(0, 120) || undefined,
    consent: true,
    idempotencyKey,
  });

  liveStartsThisInstance += 1;
  creditsMemo = null;
  dedupe.set(dedupeKey, { tryOnId: created.id, expires: Date.now() + DEDUPE_TTL_MS });
  await ledger({ event: "create", tryOnId: created.id, idempotencyKey, creditsBefore });
  return { jobId: created.id, mode: "live", deduped: false };
}

// ---------------------------------------------------------------------------
// Poll a try-on (one retrieve per call; the browser does the looping)
// ---------------------------------------------------------------------------

export type PollResult =
  | { status: "pending" }
  | { status: "failed"; message: string }
  | {
      status: "success";
      /** Result bytes exactly as Clothsy sent them, so the embedded XMP AI label survives. */
      bytes: Uint8Array;
      contentType: string;
      /** Whether the IPTC "compositeWithTrainedAlgorithmicMedia" XMP label was found in the bytes. */
      aiLabel: "xmp-verified" | "not-detected" | "mock";
    }
  | { status: "success-remote"; resultUrl: string }; // too big to relay; browser loads it directly

const JOB_ID_RE = /^[A-Za-z0-9_-]{6,128}$/;
const statusMemo = new Map<string, { value: TryOn; at: number }>();
const STATUS_MEMO_MS = 2_000; // 60 status checks/min per account: share them across tabs

export async function pollTryOn(jobId: string): Promise<PollResult> {
  if (!JOB_ID_RE.test(jobId)) throw new GuardError("NOT_FOUND", "Unknown try-on.", 404);
  if (jobId.startsWith("mock_")) return mockPoll(jobId);
  if (getConfig().mock) throw new GuardError("NOT_FOUND", "Unknown try-on.", 404);

  const memo = statusMemo.get(jobId);
  let tryOn: TryOn;
  if (memo && Date.now() - memo.at < STATUS_MEMO_MS) {
    tryOn = memo.value;
  } else {
    tryOn = await getClient().tryons.retrieve(jobId);
    statusMemo.set(jobId, { value: tryOn, at: Date.now() });
    if (statusMemo.size > 500) statusMemo.delete(statusMemo.keys().next().value!);
  }

  if (tryOn.status === "pending") return { status: "pending" };
  statusMemo.delete(jobId);

  if (tryOn.status === "failed") {
    dedupeForget(jobId); // let the shopper try again with the same photo
    await ledger({ event: "failed_refunded", tryOnId: jobId, note: tryOn.message });
    return { status: "failed", message: tryOn.message ?? "That try-on did not finish. No credit was used." };
  }

  if (!tryOn.resultUrl) return { status: "failed", message: "That try-on did not finish. No credit was used." };
  const relayed = await downloadResult(tryOn.resultUrl);
  await ledger({ event: "success", tryOnId: jobId, note: relayed.status === "success" ? relayed.aiLabel : "remote" });
  return relayed;
}

const AI_LABEL_MARKER = new TextEncoder().encode("compositeWithTrainedAlgorithmicMedia");

function containsBytes(haystack: Uint8Array, needle: Uint8Array): boolean {
  outer: for (let i = 0; i <= haystack.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) if (haystack[i + j] !== needle[j]) continue outer;
    return true;
  }
  return false;
}

/** Fetch the result before its 24 h expiry. Bytes are never re-encoded. */
async function downloadResult(resultUrl: string): Promise<PollResult> {
  const res = await fetch(resultUrl, { signal: AbortSignal.timeout(7_000), cache: "no-store" });
  if (!res.ok) throw new ConnectionError(`Result download failed with HTTP ${res.status}`);
  const declared = Number(res.headers.get("content-length") ?? "0");
  if (declared > MAX_RELAY_BYTES) return { status: "success-remote", resultUrl };
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.byteLength > MAX_RELAY_BYTES) return { status: "success-remote", resultUrl };
  return {
    status: "success",
    bytes,
    contentType: res.headers.get("content-type") ?? sniffImageType(bytes) ?? "application/octet-stream",
    aiLabel: containsBytes(bytes, AI_LABEL_MARKER) ? "xmp-verified" : "not-detected",
  };
}

// ---------------------------------------------------------------------------
// Mock mode: same code paths and SDK error types, zero credits
// ---------------------------------------------------------------------------

function mockStart(scenario: MockScenario): StartTryOnResult {
  switch (scenario) {
    case "person_rejected":
      throw new ValidationError("mock", { code: "PERSON_PHOTO_REJECTED", status: 422 });
    case "garment_rejected":
      throw new ValidationError("mock", { code: "GARMENT_REJECTED", status: 422 });
    case "rate_limited":
      throw new RateLimitError("mock", { code: "RATE_LIMITED", status: 429, retryAfter: 5 });
    case "no_credits":
      throw new InsufficientCreditsError("mock", { code: "INSUFFICIENT_CREDITS", status: 402 });
  }
  const jobId = `mock_${scenario}_${Date.now()}_${randomBytes(4).toString("hex")}`;
  return { jobId, mode: "mock", deduped: false };
}

const MOCK_DURATION_MS: Record<string, number> = { success: 5_000, slow: 25_000, failed: 6_000 };

function mockPoll(jobId: string): PollResult {
  const [, scenario, startedAt] = jobId.split("_");
  const started = Number(startedAt);
  if (!Number.isFinite(started)) throw new GuardError("NOT_FOUND", "Unknown try-on.", 404);
  if (scenario === "stuck") return { status: "pending" }; // exercises the client timeout
  if (Date.now() - started < (MOCK_DURATION_MS[scenario] ?? 5_000)) return { status: "pending" };
  if (scenario === "failed") return { status: "failed", message: "That try-on did not finish. Your credit has been returned." };
  return { status: "success", bytes: new TextEncoder().encode(MOCK_SVG), contentType: "image/svg+xml", aiLabel: "mock" };
}

const MOCK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1024" viewBox="0 0 768 1024">
<rect width="768" height="1024" fill="#efe6d2"/>
<g fill="none" stroke="#1f4e5f" stroke-width="10" stroke-linejoin="round">
<circle cx="384" cy="190" r="70" fill="#d9c7a3"/>
<path d="M234 330 L314 280 Q384 320 454 280 L534 330 L604 470 L534 500 L514 430 L514 760 L254 760 L254 430 L234 500 L164 470 Z" fill="#fff"/>
<path d="M300 300 L480 700" stroke="#2a9d8f" stroke-width="40"/>
<path d="M300 760 L300 960 M468 760 L468 960"/>
</g>
<g font-family="monospace" text-anchor="middle">
<text x="384" y="860" font-size="40" fill="#1f4e5f" font-weight="bold">MOCK RESULT</text>
<text x="384" y="905" font-size="22" fill="#1f4e5f">AI-generated try-on preview (simulated)</text>
<text x="384" y="940" font-size="18" fill="#1f4e5f">No credits were used</text>
</g>
<text x="384" y="560" font-family="monospace" font-size="120" fill="#1f4e5f" fill-opacity="0.12" text-anchor="middle" transform="rotate(-30 384 560)">MOCK</text>
</svg>`;
