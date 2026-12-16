"use client";

import { useId, useState } from "react";
import { AiBadge } from "./AiBadge";
import { ModelArt } from "./ModelArt";

/**
 * Before/after comparison. A full-size, invisible range input sits on top, so
 * mouse drag, touch drag and arrow keys all work with native semantics.
 */
export function BeforeAfter({
  beforeUrl,
  afterUrl,
  afterAlt,
}: {
  beforeUrl: string;
  afterUrl: string;
  afterAlt: string;
}) {
  const [pos, setPos] = useState(50);
  const [beforeBroken, setBeforeBroken] = useState(false);
  const hintId = useId();

  return (
    <div className="relative mx-auto aspect-[3/4] w-full max-w-[min(100%,calc(62dvh*0.75))] select-none sm:max-w-[min(100%,calc((min(92dvh,880px)-9rem)*0.75))] overflow-hidden rounded-xl bg-paper-deep">
      {/* eslint-disable-next-line @next/next/no-img-element -- object URL */}
      <img src={afterUrl} alt={afterAlt} className="absolute inset-0 h-full w-full object-contain" draggable={false} />
      <div className="absolute inset-0 bg-paper-deep" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        {beforeBroken || !beforeUrl ? (
          // Demo model photo not added yet: show the neutral stand-in instead of a broken image.
          <ModelArt className="h-full w-full" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- object URL or demo path
          <img
            src={beforeUrl}
            alt="The original photo, before the try-on"
            className="h-full w-full object-contain"
            draggable={false}
            onError={() => setBeforeBroken(true)}
          />
        )}
      </div>

      <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-card/90 px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-ink">
        Before
      </span>
      <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-card/90 px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-ink">
        After
      </span>
      <AiBadge className="pointer-events-none absolute bottom-3 right-3 z-10" />

      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Compare before and after"
        aria-describedby={hintId}
        aria-valuetext={`${pos}% before, ${100 - pos}% after`}
        className="peer absolute inset-0 z-20 h-full w-full cursor-ew-resize appearance-none opacity-0"
      />
      <span id={hintId} className="sr-only">
        Use the left and right arrow keys to move the divider.
      </span>

      {/* Divider and handle (visual only; focus ring follows the input) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 z-10 w-0.5 -translate-x-1/2 bg-card shadow-[0_0_0_1px_rgb(29_42_51/0.3)]"
        style={{ left: `${pos}%` }}
      >
        <span className="absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-ink bg-card text-ink shadow-md">
          <svg viewBox="0 0 24 24" className="h-5 w-5" focusable="false">
            <path d="M9 6l-6 6 6 6M15 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 rounded-xl peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:-outline-offset-3 peer-focus-visible:outline-teal"
      />
    </div>
  );
}
