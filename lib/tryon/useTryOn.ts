"use client";

import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { hasAiXmpMarker } from "@/lib/demo/demo";
import type { DemoResult } from "@/lib/demo/types";
import { getDemoModel } from "@/lib/demo-models";
import { asTryOnError, isAbort, pollTryOn, postTryOn, tryOnError, type PollOutcome, type StartResponse } from "./api";
import { preparePersonPhoto } from "./prepare-image";
import type { TryOnError, TryOnPhase, TryOnRequest, TryOnState, UseTryOn } from "./types";

const TIMEOUT_MS = 90_000;
const FIRST_POLL_MS = 2_500;
const BASE_INTERVAL_MS = 2_500;
const BACKOFF_AFTER_MS = 20_000;
const BACKOFF_FACTOR = 1.25;
const MAX_INTERVAL_MS = 5_000;
const RATE_LIMIT_WAIT_MS = 5_000;
const MAX_POLL_FAILURES = 3;
const TICK_MS = 250;
/** Demo results load in milliseconds; keep the short "loading" state readable instead of flashing. */
const DEMO_MIN_MS = 450;

const INITIAL: TryOnState = { phase: "idle", elapsedMs: 0, timeoutMs: TIMEOUT_MS };

/** One shopper click and everything a retry needs to repeat it faithfully. */
interface Session {
  req: TryOnRequest;
  clickId: string;
  /** Prepared once; retries resend these exact bytes. */
  prepared?: Blob;
  beforeUrl: string;
  job?: StartResponse;
  /** Last error came from polling and was transient: retry() resumes the same job. */
  resumable: boolean;
}

function newClickId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // randomUUID needs a secure context; plain-http LAN testing on phones doesn't have one.
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const id = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(id);
      reject(signal.reason);
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * Polls until the job finishes. First poll after 2.5 s, then every 2.5 s; past
 * 20 s the interval grows ×1.25 per poll up to 5 s (stays well under the 60
 * status checks/min account limit even with a few tabs open). Gives up after 90 s.
 */
async function pollUntilDone(jobId: string, signal: AbortSignal): Promise<Exclude<PollOutcome, { status: "pending" }>> {
  const startedAt = Date.now();
  let delay = FIRST_POLL_MS;
  let interval = BASE_INTERVAL_MS;
  let failures = 0;

  for (;;) {
    const remaining = TIMEOUT_MS - (Date.now() - startedAt);
    if (remaining <= 0) throw tryOnError("TIMEOUT");
    await sleep(Math.min(delay, remaining), signal);

    try {
      const outcome = await pollTryOn(jobId, signal);
      failures = 0;
      if (outcome.status !== "pending") return outcome;
    } catch (err) {
      if (isAbort(err, signal)) throw err;
      const e = asTryOnError(err);
      if (e.code === "RATE_LIMITED") {
        delay = e.retryAfter ? e.retryAfter * 1000 : RATE_LIMIT_WAIT_MS;
        continue;
      }
      if (!e.retryable || ++failures > MAX_POLL_FAILURES) throw e;
    }

    if (Date.now() - startedAt > BACKOFF_AFTER_MS) interval = Math.min(interval * BACKOFF_FACTOR, MAX_INTERVAL_MS);
    delay = interval;
  }
}

/**
 * Demo mode: fetch the pre-generated result shipped in /public/demo. The bytes are kept
 * exactly as served (never re-encoded), so Clothsy's XMP AI label stays inside.
 */
async function loadDemoResult(demo: DemoResult, signal: AbortSignal): Promise<{ blob: Blob; aiLabel: string }> {
  const started = Date.now();
  let res: Response;
  try {
    res = await fetch(demo.image, { signal });
  } catch (err) {
    if (isAbort(err, signal)) throw err;
    throw tryOnError("NETWORK");
  }
  if (!res.ok) {
    throw tryOnError("DEMO_UNAVAILABLE", "The pre-generated try-on couldn't be loaded. Try again, or turn off demo mode for a normal try-on.", {
      status: 500,
    });
  }
  const raw = await res.blob();
  const blob = raw.type === demo.contentType ? raw : new Blob([raw], { type: demo.contentType });
  const aiLabel = (await hasAiXmpMarker(blob)) ? "xmp-verified" : "not-detected";
  const wait = DEMO_MIN_MS - (Date.now() - started);
  if (wait > 0) await sleep(wait, signal);
  return { blob, aiLabel };
}

/**
 * The engine lives outside React state so async work never reads stale
 * closures; React only receives snapshots through setState.
 */
function createEngine(setState: Dispatch<SetStateAction<TryOnState>>) {
  let session: Session | null = null;
  let ctrl: AbortController | null = null;
  let ticker: ReturnType<typeof setInterval> | undefined;
  let phase: TryOnPhase = "idle";
  const urls = new Set<string>();

  const patch = (p: Partial<TryOnState>) => {
    if (p.phase) phase = p.phase;
    setState((s) => ({ ...s, ...p }));
  };
  const track = (url: string) => {
    urls.add(url);
    return url;
  };
  const revokeAll = () => {
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls.clear();
  };
  const running = () => ctrl !== null;

  function halt() {
    ctrl?.abort();
    ctrl = null;
    clearInterval(ticker);
    ticker = undefined;
  }

  function buildForm(s: Session): FormData {
    const form = new FormData();
    form.set("consent", "true");
    form.set("clickId", s.clickId);
    if (s.req.garment) {
      // A listing made in this browser: the server has never seen it, so send the photo itself.
      form.set("garment", s.req.garment.blob, "garment.jpg");
      form.set("garmentTitle", s.req.garment.title);
    } else {
      form.set("listingId", s.req.listingId);
    }
    if (s.prepared) form.set("person", s.prepared, "person.jpg");
    else if (s.req.person.kind === "preset") form.set("personPreset", s.req.person.modelId);
    if (s.req.mockScenario) form.set("mockScenario", s.req.mockScenario);
    return form;
  }

  async function run(s: Session, from: "post" | "poll") {
    halt();
    const c = new AbortController();
    ctrl = c;
    s.resumable = false;
    const t0 = Date.now();
    patch({ elapsedMs: 0, error: undefined, result: undefined });
    ticker = setInterval(() => patch({ elapsedMs: Date.now() - t0 }), TICK_MS);

    const finish = (p: Partial<TryOnState>) => {
      if (ctrl !== c) return; // superseded by cancel/reset/another run
      halt();
      patch({ ...p, elapsedMs: Date.now() - t0 });
    };

    let stage: "prepare" | "post" | "poll" = from;
    try {
      const demo = s.req.demo;
      if (demo) {
        // Pre-generated result: no photo upload, no API call, no credits.
        patch({ phase: "preparing", jobId: undefined });
        const { blob, aiLabel } = await loadDemoResult(demo, c.signal);
        if (c.signal.aborted) return;
        const jobId = `demo-${demo.tryOnId}`;
        finish({
          phase: "success",
          jobId,
          result: {
            jobId,
            listingId: s.req.listingId,
            mode: "demo",
            deduped: false,
            blob,
            objectUrl: track(URL.createObjectURL(blob)),
            aiLabel,
            beforeUrl: s.beforeUrl,
            createdAt: new Date().toISOString(),
          },
        });
        return;
      }
      if (from === "post") {
        if (s.req.person.kind === "file" && !s.prepared) {
          stage = "prepare";
          patch({ phase: "preparing", jobId: undefined });
          const prepared = await preparePersonPhoto(s.req.person.file);
          if (c.signal.aborted) return;
          s.prepared = prepared;
          s.beforeUrl = track(URL.createObjectURL(prepared));
        }
        stage = "post";
        s.job = undefined;
        patch({ phase: "starting", jobId: undefined });
        s.job = await postTryOn(buildForm(s), c.signal);
      }
      const job = s.job;
      if (!job) throw tryOnError("INTERNAL_ERROR");
      stage = "poll";
      patch({ phase: "pending", jobId: job.jobId });

      const outcome = await pollUntilDone(job.jobId, c.signal);
      if (c.signal.aborted) return;
      if (outcome.status === "failed") {
        finish({ phase: "failed", error: tryOnError("TRYON_FAILED", outcome.message) });
        return;
      }
      finish({
        phase: "success",
        result: {
          jobId: job.jobId,
          listingId: s.req.listingId,
          mode: job.mode,
          deduped: job.deduped,
          blob: outcome.blob,
          objectUrl: outcome.remoteUrl ?? track(URL.createObjectURL(outcome.blob)),
          aiLabel: outcome.aiLabel,
          beforeUrl: s.beforeUrl,
          createdAt: new Date().toISOString(),
        },
      });
    } catch (err) {
      if (isAbort(err, c.signal)) return;
      const e = asTryOnError(err);
      s.resumable = stage === "poll" && e.retryable;
      finish({ phase: "error", error: e });
    }
  }

  function fail(error: TryOnError) {
    patch({ ...INITIAL, phase: "error", error });
  }

  return {
    start(req: TryOnRequest) {
      if (running()) return;
      if (req.consent !== true) return fail(tryOnError("CONSENT_REQUIRED", "Please confirm consent before trying on."));
      revokeAll();
      session = {
        req,
        clickId: newClickId(),
        beforeUrl: req.person.kind === "preset" ? (getDemoModel(req.person.modelId)?.image ?? "") : "",
        resumable: false,
      };
      setState({ ...INITIAL, phase: req.person.kind === "file" || req.demo ? "preparing" : "starting" });
      void run(session, "post");
    },

    retry() {
      if (running() || !session) return;
      if (phase === "failed") {
        // Clothsy refunded the failed job, so this is a genuinely new (chargeable) click.
        session.clickId = newClickId();
        session.job = undefined;
        void run(session, "post");
      } else if (phase === "error") {
        // Same clickId on re-POST → same Clothsy idempotency key → never charged twice.
        void run(session, session.resumable && session.job ? "poll" : "post");
      }
    },

    cancel() {
      if (!running() || !session) return;
      halt();
      session.resumable = session.job !== undefined;
      patch({ phase: "error", error: tryOnError("CANCELLED") });
    },

    reset() {
      halt();
      revokeAll();
      session = null;
      phase = "idle";
      setState(INITIAL);
    },

    /** Unmount: same as reset without touching React state. */
    dispose() {
      halt();
      revokeAll();
      session = null;
      phase = "idle";
    },
  };
}

export function useTryOn(): UseTryOn {
  const [state, setState] = useState<TryOnState>(INITIAL);
  const [engine] = useState(() => createEngine(setState));

  useEffect(() => () => engine.dispose(), [engine]);

  return useMemo(
    () => ({ state, start: engine.start, retry: engine.retry, cancel: engine.cancel, reset: engine.reset }),
    [state, engine],
  );
}
