"use client";

import { useEffect, useRef, useState } from "react";
import { KitThumb } from "./KitThumb";
import type { TryOnPhase } from "@/lib/tryon/types";
import { btnSecondary, type TryOnKit } from "./shared";

const STEPS = ["Preparing photo", "Fitting the kit", "Finishing"];

/** Eases toward ~90% over ~25 s and never claims to be done before it is. */
function progressAt(ms: number): number {
  return Math.min(92, 92 * (1 - Math.exp(-ms / 9000)));
}

function stepFor(phase: TryOnPhase, ms: number): number {
  if (phase === "preparing") return 0;
  if (phase === "starting" || ms < 15000) return 1;
  return 2;
}

function reassurance(ms: number): string {
  if (ms >= 90000) return "Still waiting for your result. Waiting never costs extra; you can cancel any time.";
  if (ms >= 45000) return "Still on it. Busy moments can take up to a minute and a half. You can keep waiting or cancel.";
  if (ms >= 20000) return "Taking a little longer than usual. Detailed kits need a few extra seconds.";
  return "This usually takes 20 to 40 seconds. Keep this window open.";
}

export function ProgressView({
  phase,
  elapsedMs,
  kit,
  onCancel,
  demo = false,
}: {
  phase: TryOnPhase;
  elapsedMs: number;
  kit: TryOnKit;
  onCancel: () => void;
  /** Demo mode: a pre-generated file is loading. No AI work happens, so no steps or progress estimate. */
  demo?: boolean;
}) {
  if (demo) return <DemoLoading kit={kit} onCancel={onCancel} />;
  return <LiveProgress phase={phase} elapsedMs={elapsedMs} kit={kit} onCancel={onCancel} />;
}

function DemoLoading({ kit, onCancel }: { kit: TryOnKit; onCancel: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);
  return (
    <div className="flex flex-col items-center gap-6 py-2 text-center">
      <div className="grid h-40 w-40 place-items-center rounded-full bg-paper-deep">
        <KitThumb kit={kit} uid={`progress-${kit.id}`} className="h-28 w-28" />
      </div>
      <div>
        <h2 ref={headingRef} tabIndex={-1} className="font-display text-2xl font-bold uppercase outline-none">
          Loading the pre-generated try-on
        </h2>
        <p className="mt-1 text-sm text-ink-soft">
          Demo mode: this result was made earlier with Clothsy AI, so it opens instantly. No credits are used.
        </p>
      </div>
      <button type="button" onClick={onCancel} className={`${btnSecondary} w-full sm:w-auto`}>
        Cancel
      </button>
    </div>
  );
}

function LiveProgress({
  phase,
  elapsedMs,
  kit,
  onCancel,
}: {
  phase: TryOnPhase;
  elapsedMs: number;
  kit: TryOnKit;
  onCancel: () => void;
}) {
  // Local ticker so the UI stays smooth even if the hook updates elapsedMs coarsely.
  const [local, setLocal] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // The Create button just unmounted: move focus here (not onto Cancel, so a stray Enter can't cancel).
  useEffect(() => headingRef.current?.focus(), []);
  useEffect(() => {
    const t0 = performance.now();
    const id = setInterval(() => setLocal(performance.now() - t0), 250);
    return () => clearInterval(id);
  }, []);
  const ms = Math.max(elapsedMs, local);
  const pct = Math.round(progressAt(ms));
  const step = stepFor(phase, ms);
  const seconds = Math.floor(ms / 1000);

  return (
    <div className="flex flex-col items-center gap-6 py-2 text-center">
      <div className="relative grid h-40 w-40 place-items-center rounded-full bg-paper-deep">
        <KitThumb kit={kit} uid={`progress-${kit.id}`} className="h-28 w-28 motion-safe:animate-[pulse_2.4s_ease-in-out_infinite]" />
        <span className="absolute inset-0 rounded-full border-4 border-teal/20 border-t-teal motion-safe:animate-spin" aria-hidden="true" />
      </div>

      <div>
        <h2 ref={headingRef} tabIndex={-1} className="font-display text-2xl font-bold uppercase outline-none">
          Fitting your kit
        </h2>
        <p className="mt-1 text-sm text-ink-soft" aria-live="polite">
          {reassurance(ms)}
        </p>
      </div>

      <ol className="grid w-full grid-cols-3 gap-2 text-left" aria-label="Progress">
        {STEPS.map((label, i) => {
          const state = i < step ? "done" : i === step ? "current" : "todo";
          return (
            <li key={label} aria-current={state === "current" ? "step" : undefined} className="flex flex-col gap-1.5">
              <span className={`h-1.5 rounded-full ${state === "todo" ? "bg-ink/10" : state === "done" ? "bg-teal" : "bg-mustard"}`} />
              <span className={`text-xs leading-tight ${state === "todo" ? "text-ink-faint" : "font-semibold text-ink"}`}>
                {state === "done" && <span aria-hidden="true">✓ </span>}
                {label}
                <span className="sr-only">{state === "done" ? " (done)" : state === "current" ? " (in progress)" : ""}</span>
              </span>
            </li>
          );
        })}
      </ol>

      <div className="w-full">
        <div
          role="progressbar"
          aria-label="Try-on progress (estimate)"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          className="h-3 w-full overflow-hidden rounded-full bg-ink/10"
        >
          <div className="h-full rounded-full bg-teal transition-[width] duration-300 ease-out" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 flex justify-between font-mono text-xs text-ink-faint">
          <span>{seconds}s elapsed</span>
          <span>estimate</span>
        </p>
      </div>

      <button type="button" onClick={onCancel} className={`${btnSecondary} w-full sm:w-auto`}>
        Cancel
      </button>
    </div>
  );
}
