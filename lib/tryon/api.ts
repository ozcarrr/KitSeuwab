/**
 * Typed fetch helpers for the try-on routes. Browser-only. Every failure is
 * thrown as a plain TryOnError object (see isTryOnError), except aborts, which
 * are rethrown untouched so callers can tell "cancelled" from "failed".
 */
import type { BudgetStatus, TryOnError } from "./types";

const PHOTO_CODES = new Set([
  "PERSON_PHOTO_REJECTED",
  "IMAGE_REJECTED",
  "IMAGE_TOO_LARGE",
  "UNSUPPORTED_IMAGE",
  "PHOTO_UNREADABLE",
  "PHOTO_TOO_SMALL",
]);
const BUDGET_CODES = new Set(["INSUFFICIENT_CREDITS", "BUDGET_RESERVED", "LIVE_DISABLED"]);
const RETRYABLE_CODES = new Set([
  "RATE_LIMITED",
  "CONNECTION_ERROR",
  "UNAVAILABLE",
  "UPSTREAM_ERROR",
  "INTERNAL_ERROR",
  "TIMEOUT",
  "NETWORK",
  "CANCELLED",
  "TRYON_FAILED", // Clothsy refunded; retry() starts a fresh click
]);

const DEFAULT_MESSAGES: Record<string, string> = {
  TIMEOUT: "This try-on is taking longer than expected. You can keep waiting or try again.",
  NETWORK: "We couldn't reach the server. Check your connection and try again.",
  CANCELLED: "Try-on stopped. You can pick it up again.",
  RATE_LIMITED: "Lots of try-ons right now. Please wait a few seconds and try again.",
  PHOTO_UNREADABLE: "We couldn't read that photo. Please use a JPEG or PNG.",
  PHOTO_TOO_SMALL: "That photo is too small. Please use one that is at least 400 pixels on its shorter side.",
  IMAGE_TOO_LARGE: "That photo is too large. Please use a smaller JPEG or PNG.",
  UNSUPPORTED_IMAGE: "That file type isn't supported. Please use a JPEG or PNG.",
  PERSON_PHOTO_REJECTED: "That photo didn't work for a try-on. Try a well-lit, front-facing, full-body photo.",
  TRYON_FAILED: "That try-on did not finish. No credit was used.",
};
const BUDGET_MESSAGE = "Live try-ons are unavailable right now. Demo models and saved results still work.";
const GENERIC_MESSAGE = "Something went wrong. Please try again.";

/** Build a fully classified TryOnError. `message` should already be shopper-safe (server text or our own). */
export function tryOnError(
  code: string,
  message?: string,
  opts: { status?: number; retryAfter?: number } = {},
): TryOnError {
  const budgetProblem = BUDGET_CODES.has(code);
  return {
    code,
    message: message?.trim() || DEFAULT_MESSAGES[code] || (budgetProblem ? BUDGET_MESSAGE : GENERIC_MESSAGE),
    ...(opts.retryAfter !== undefined ? { retryAfter: opts.retryAfter } : {}),
    retryable: RETRYABLE_CODES.has(code) || (opts.status !== undefined && opts.status >= 500),
    photoProblem: PHOTO_CODES.has(code),
    budgetProblem,
  };
}

export function isTryOnError(value: unknown): value is TryOnError {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.code === "string" && typeof v.message === "string" && typeof v.retryable === "boolean";
}

/** Anything thrown → TryOnError (unknown exceptions never leak their raw text to shoppers). */
export function asTryOnError(err: unknown): TryOnError {
  return isTryOnError(err) ? err : tryOnError("INTERNAL_ERROR");
}

export function isAbort(err: unknown, signal?: AbortSignal): boolean {
  return signal?.aborted === true || (err instanceof DOMException && err.name === "AbortError");
}

function fallbackCode(status: number): string {
  if (status === 429) return "RATE_LIMITED";
  if (status === 404) return "NOT_FOUND";
  if (status === 413) return "IMAGE_TOO_LARGE";
  if (status === 415) return "UNSUPPORTED_IMAGE";
  if (status >= 500) return "INTERNAL_ERROR";
  return "INVALID_REQUEST";
}

async function errorFromResponse(res: Response): Promise<TryOnError> {
  let body: { error?: { code?: unknown; message?: unknown; retryAfter?: unknown } } = {};
  try {
    body = await res.json();
  } catch {
    // Non-JSON error page (proxy, crash): fall back to the status code.
  }
  const e = body.error ?? {};
  const header = Number(res.headers.get("Retry-After"));
  const retryAfter =
    typeof e.retryAfter === "number" ? e.retryAfter : Number.isFinite(header) && header > 0 ? header : undefined;
  return tryOnError(
    typeof e.code === "string" && e.code ? e.code : fallbackCode(res.status),
    typeof e.message === "string" ? e.message : undefined,
    { status: res.status, retryAfter: res.status === 429 ? retryAfter : undefined },
  );
}

/** fetch() that maps transport failures to NETWORK and leaves aborts alone. */
async function send(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (err) {
    if (isAbort(err, init.signal ?? undefined)) throw err;
    throw tryOnError("NETWORK");
  }
}

export interface StartResponse {
  jobId: string;
  mode: "mock" | "live";
  deduped: boolean;
}

/** POST /api/tryon. The form must already carry consent, clickId, listingId and person/personPreset. */
export async function postTryOn(form: FormData, signal?: AbortSignal): Promise<StartResponse> {
  const res = await send("/api/tryon", { method: "POST", body: form, signal });
  if (!res.ok) throw await errorFromResponse(res);
  const data = (await res.json()) as Partial<StartResponse>;
  if (typeof data.jobId !== "string") throw tryOnError("INTERNAL_ERROR");
  return { jobId: data.jobId, mode: data.mode === "live" ? "live" : "mock", deduped: data.deduped === true };
}

export type PollOutcome =
  | { status: "pending" }
  | { status: "failed"; message: string }
  /** remoteUrl is set only when the bytes couldn't be fetched (CORS): blob is then empty. */
  | { status: "success"; blob: Blob; aiLabel: string; remoteUrl?: string };

/** One GET /api/tryon/[id]. */
export async function pollTryOn(jobId: string, signal?: AbortSignal): Promise<PollOutcome> {
  const res = await send(`/api/tryon/${encodeURIComponent(jobId)}`, { cache: "no-store", signal });
  if (!res.ok) throw await errorFromResponse(res);

  if (res.headers.get("X-Tryon-Status") === "success") {
    // Keep the bytes exactly as sent: the XMP AI label lives inside the file.
    return { status: "success", blob: await res.blob(), aiLabel: res.headers.get("X-AI-Label") || "not-detected" };
  }

  const body = (await res.json().catch(() => ({}))) as { status?: string; message?: string; resultUrl?: string };
  if (body.status === "pending") return { status: "pending" };
  if (body.status === "failed") return { status: "failed", message: body.message || DEFAULT_MESSAGES.TRYON_FAILED };
  if (body.status === "success" && typeof body.resultUrl === "string" && /^https?:\/\//.test(body.resultUrl)) {
    return fetchRemoteResult(body.resultUrl, signal);
  }
  throw tryOnError("INTERNAL_ERROR");
}

async function fetchRemoteResult(url: string, signal?: AbortSignal): Promise<PollOutcome> {
  try {
    const res = await fetch(url, { signal });
    if (res.ok) return { status: "success", blob: await res.blob(), aiLabel: "remote" };
  } catch (err) {
    if (isAbort(err, signal)) throw err;
    // Most likely CORS: the image can still be shown by URL, just not saved.
  }
  return { status: "success", blob: new Blob([]), aiLabel: "remote", remoteUrl: url };
}

/** GET /api/credits. */
export async function getCredits(signal?: AbortSignal): Promise<BudgetStatus> {
  const res = await send("/api/credits", { cache: "no-store", signal });
  if (!res.ok) throw await errorFromResponse(res);
  return (await res.json()) as BudgetStatus;
}
