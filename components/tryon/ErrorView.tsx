"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { TryOnError } from "@/lib/tryon/types";
import { PhotoTips } from "./PhotoTips";
import { btnPrimary, btnSecondary } from "./shared";

/** Counts down from `seconds` to 0, once per second. */
function useCountdown(seconds: number | undefined): number {
  const [left, setLeft] = useState(seconds ?? 0);
  useEffect(() => {
    if (!seconds) return;
    const end = Date.now() + seconds * 1000;
    const id = setInterval(() => {
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) clearInterval(id);
    }, 250);
    return () => clearInterval(id);
  }, [seconds]);
  return left;
}

/**
 * Every failure state, driven by the TryOnError flags. Shoppers never see raw
 * codes, only a tiny muted reference line for support.
 */
export function ErrorView({
  failed,
  error,
  onRetry,
  onChoosePhoto,
  onStartOver,
  onClose,
}: {
  failed: boolean;
  error?: TryOnError;
  onRetry: () => void;
  onChoosePhoto: () => void;
  onStartOver: () => void;
  onClose: () => void;
}) {
  const wait = useCountdown(error?.retryAfter);

  let title = "Something went wrong";
  let body: ReactNode = error?.message ?? "We couldn't make this try-on.";
  let actions: ReactNode;

  if (failed) {
    title = "That try-on didn't finish";
    body = "No credit was used. These things happen now and then; another go usually works.";
    actions = (
      <>
        <button type="button" className={btnPrimary} onClick={onRetry} autoFocus>Try again</button>
        <button type="button" className={btnSecondary} onClick={onStartOver}>Start over</button>
      </>
    );
  } else if (error?.photoProblem) {
    title = "Let's try a different photo";
    body = (
      <>
        <span className="block">{error.message}</span>
        <span className="mt-3 block rounded-xl bg-paper-deep/60 p-3 text-left">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Photos that work best</span>
          <PhotoTips />
        </span>
      </>
    );
    actions = (
      <>
        <button type="button" className={btnPrimary} onClick={onChoosePhoto} autoFocus>Choose another photo</button>
        <button type="button" className={btnSecondary} onClick={onClose}>Close</button>
      </>
    );
  } else if (error?.budgetProblem) {
    title = "Try-on is resting";
    // Server budget messages already say when to come back ("tomorrow" / "a little later").
    body = error.message;
    actions = <button type="button" className={btnPrimary} onClick={onClose} autoFocus>Close</button>;
  } else if (error?.code === "GARMENT_REJECTED") {
    // The seller's photo is the problem: starting over on this kit would fail the same way.
    title = "Try another kit";
    actions = <button type="button" className={btnPrimary} onClick={onClose} autoFocus>Back to the kit</button>;
  } else if (error?.code === "TIMEOUT") {
    title = "This one is taking a while";
    body = "Your try-on may still be on its way. Keep waiting, or cancel and try again later. Waiting never costs extra.";
    actions = (
      <>
        <button type="button" className={btnPrimary} onClick={onRetry} autoFocus>Keep waiting</button>
        <button type="button" className={btnSecondary} onClick={onStartOver}>Cancel</button>
      </>
    );
  } else if (error?.retryable) {
    title = wait > 0 ? "Busy moment" : "Let's try that again";
    // The server's generic rate-limit text ("in a minute") would contradict the countdown.
    if (error.code === "RATE_LIMITED" && error.retryAfter) {
      body = wait > 0 ? "Lots of try-ons right now. You can try again in a few seconds." : "Lots of try-ons right now. It should work now.";
    }
    actions = (
      <>
        <button type="button" className={btnPrimary} onClick={onRetry} disabled={wait > 0} autoFocus>
          {wait > 0 ? `Try again in ${wait}s` : "Try again"}
        </button>
        <button type="button" className={btnSecondary} onClick={onStartOver}>Start over</button>
      </>
    );
  } else {
    actions = (
      <>
        <button type="button" className={btnPrimary} onClick={onStartOver} autoFocus>Start over</button>
        <button type="button" className={btnSecondary} onClick={onClose}>Close</button>
      </>
    );
  }

  return (
    <div role="alert" className="flex flex-col items-center gap-5 py-2 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-stamp/10 text-stamp" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7.5v5.5M12 16.5v.01" />
        </svg>
      </span>
      <div>
        <h2 className="font-display text-2xl font-bold uppercase">{title}</h2>
        <div className="mt-2 text-sm text-ink-soft">{body}</div>
      </div>
      <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">{actions}</div>
      {(error?.code || failed) && (
        <p className="font-mono text-[11px] text-ink-faint">Ref: {error?.code ?? "FAILED"}</p>
      )}
    </div>
  );
}
