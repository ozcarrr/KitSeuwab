/**
 * P3 CONTRACT between the client try-on pipeline (lib/tryon/*) and the UI
 * (components/tryon/*). Browser-safe: no server imports here. Both sides code
 * against these types; change them only through the orchestrator.
 */

import type { DemoResult } from "@/lib/demo/types";

/** Mirrors MOCK_SCENARIOS in lib/clothsy.ts (server-only; don't import it client-side). */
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

/** Mirrors BudgetStatus returned by GET /api/credits. */
export interface BudgetStatus {
  mode: "mock" | "live";
  liveEnabled: boolean;
  credits: number | null;
  creditFloor: number;
  spendable: number | null;
  liveStartsLeftThisInstance: number;
  costPerTryOn: number;
  reason?: string;
}

export type PersonSource =
  | { kind: "file"; file: File } // raw user file; the pipeline prepares it (resize/strip metadata)
  | { kind: "preset"; modelId: string }; // id from lib/demo-models.ts

export interface TryOnRequest {
  /** Seed listing id, or a user listing id (then kept for locker metadata only). */
  listingId: string;
  /**
   * P4: a listing made in this browser. When present, the form sends `garment` (file
   * "garment.jpg") + `garmentTitle` INSTEAD of `listingId`. Seed listings leave it out.
   */
  garment?: { blob: Blob; title: string };
  person: PersonSource;
  /** Must be true: the UI only calls start() after the consent checkbox is ticked. */
  consent: true;
  /** Honored by the server only in mock mode. */
  mockScenario?: MockScenario;
  /**
   * P6 demo mode: a pre-generated result for this seed kit + demo model. When set, start()
   * loads this static file instead of calling /api/tryon (no credits, no API call).
   */
  demo?: DemoResult;
}

export type TryOnPhase =
  | "idle"
  | "preparing" // resizing/validating the photo in the browser
  | "starting" // POST /api/tryon in flight
  | "pending" // polling GET /api/tryon/[id]
  | "success"
  | "failed" // Clothsy finished with status failed (credit refunded)
  | "error"; // anything else: validation, rate limit, budget, network, timeout

export interface TryOnError {
  /** Server error code (e.g. PERSON_PHOTO_REJECTED, RATE_LIMITED, BUDGET_RESERVED) or client codes: TIMEOUT, NETWORK, PHOTO_UNREADABLE, CANCELLED. */
  code: string;
  /** Shopper-safe text, ready to display. */
  message: string;
  /** Seconds to wait before retrying (RATE_LIMITED). */
  retryAfter?: number;
  /** A retry of the same click makes sense (network, rate limit, timeout, 5xx). */
  retryable: boolean;
  /** The person photo is the problem: UI should offer "choose another photo". */
  photoProblem: boolean;
  /** Live try-ons are unavailable (budget/disabled/no credits): UI should point to demo models/results. */
  budgetProblem: boolean;
}

export interface TryOnResult {
  jobId: string;
  listingId: string;
  /** "demo": a pre-generated result shipped with the app (lib/demo, P6). */
  mode: "mock" | "live" | "demo";
  /** True when the server reused an earlier identical try-on (no credit spent). */
  deduped: boolean;
  /** Result bytes exactly as received (never re-encoded: the XMP AI label lives inside). */
  blob: Blob;
  /** Object URL for blob; owned by the hook, revoked on reset/unmount. */
  objectUrl: string;
  /** From X-AI-Label: "xmp-verified" | "not-detected" | "mock" | "remote" (demo: checked in the browser). */
  aiLabel: string;
  /** Object URL of the (prepared) person photo or the preset image path, for the before/after slider. */
  beforeUrl: string;
  createdAt: string;
}

export interface TryOnState {
  phase: TryOnPhase;
  jobId?: string;
  /** ms since start() (drives the progress UI). */
  elapsedMs: number;
  /** Client gives up polling after this (90 000). */
  timeoutMs: number;
  result?: TryOnResult;
  error?: TryOnError;
}

/** Return type of useTryOn() in lib/tryon/useTryOn.ts. */
export interface UseTryOn {
  state: TryOnState;
  /** New click → new clickId. Ignored while a try-on is running. */
  start(req: TryOnRequest): void;
  /** Re-send the SAME click (same clickId → Clothsy idempotency: never charged twice). */
  retry(): void;
  /** Stop polling (the try-on may still finish server-side). */
  cancel(): void;
  /** Back to idle; revokes object URLs. */
  reset(): void;
}

/** Return type of useBudget() in lib/tryon/useBudget.ts (GET /api/credits). */
export interface UseBudget {
  status: BudgetStatus | null;
  loading: boolean;
  error: string | null;
  refresh(): void;
}

/** Locker (IndexedDB) entry metadata; the blob is stored separately, unchanged. */
export interface LockerEntry {
  id: string; // = jobId
  listingId: string;
  clubNameOriginal: string;
  languageTag: string;
  mode: "mock" | "live" | "demo";
  aiLabel: string;
  /** "preset:<modelId>" or "upload" (we never store the user's photo). */
  personRef: string;
  createdAt: string;
  /** P5, optional (older entries lack them): display fields copied from the listing at save time. */
  clubNameLatin?: string;
  year?: number;
  /** The listing's try-on title, used for alt text. */
  kitTitle?: string;
}

/**
 * lib/tryon/locker.ts exports (all async, browser-only, fail soft):
 *   saveToLocker(result: TryOnResult, meta: Omit<LockerEntry, "id"|"mode"|"aiLabel"|"createdAt"|"listingId">): Promise<LockerEntry>
 *   listLocker(): Promise<LockerEntry[]>                // newest first
 *   getLockerBlob(id: string): Promise<Blob | null>
 *   removeFromLocker(id: string): Promise<void>
 *   isInLocker(id: string): Promise<boolean>
 *
 * lib/tryon/prepare-image.ts exports:
 *   preparePersonPhoto(file: File): Promise<Blob>      // JPEG, ≤1600 px long side, EXIF/GPS stripped via canvas, ≤4 MB
 *   (throws TryOnError-shaped objects with code PHOTO_UNREADABLE / IMAGE_TOO_LARGE / UNSUPPORTED_IMAGE)
 */
