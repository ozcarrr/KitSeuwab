"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { LockerItem } from "@/lib/locker/types";
import { COMPARE_MIN } from "@/lib/locker/types";
import { ClubTitle, ListingLine, ResultFrame, WhoWhen } from "./parts";
import { useResultImage } from "./useResultImage";

const backLink =
  "inline-flex min-h-11 items-center gap-1 rounded-full border-[1.5px] border-ink/25 bg-card px-4 text-sm font-semibold hover:border-ink";

/** Side-by-side view of 2–3 saved try-ons, driven by ?compare=id,id[,id]. */
export function CompareView({ items, missingCount }: { items: LockerItem[]; missingCount: number }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);
  const enough = items.length >= COMPARE_MIN;

  return (
    <section aria-labelledby="compare-title" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="compare-title"
          ref={headingRef}
          tabIndex={-1}
          className="font-display text-2xl font-bold uppercase outline-none"
        >
          Compare {enough ? `${items.length} try-ons` : "try-ons"}
        </h2>
        <Link href="/locker" className={backLink}>
          ← Back to your locker
        </Link>
      </div>

      {missingCount > 0 && (
        <p className="rounded-lg border-[1.5px] border-mustard/70 bg-card px-4 py-3 text-sm" role="status">
          {missingCount === 1 ? "1 try-on in this link isn't" : `${missingCount} try-ons in this link aren't`} in your locker on
          this device. Locker links only work on the device that saved them.
        </p>
      )}

      {!enough ? (
        <div className="sticker flex flex-col items-center gap-3 px-6 py-10 text-center">
          <p className="font-display text-lg uppercase tracking-wide">Nothing to compare</p>
          <p className="max-w-sm text-sm text-ink-soft">
            Pick 2 or 3 saved try-ons in your locker, then choose Compare.
          </p>
          <Link href="/locker" className={backLink}>
            Go to your locker
          </Link>
        </div>
      ) : (
        <>
          <p className="text-sm text-ink-soft sm:hidden">
            {items.length > 2 ? "Swipe sideways to see all three." : "Side by side."}
          </p>
          <div
            role="region"
            aria-label="Try-ons side by side"
            tabIndex={0}
            className={`grid snap-x snap-mandatory auto-cols-[calc(50%-0.375rem)] grid-flow-col gap-3 overflow-x-auto pb-2 sm:grid-flow-row sm:auto-cols-auto sm:gap-5 sm:overflow-visible ${
              items.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2 lg:mx-auto lg:w-[52rem]"
            }`}
          >
            {items.map((item) => (
              <CompareColumn key={item.entry.id} item={item} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function CompareColumn({ item }: { item: LockerItem }) {
  const image = useResultImage(item.entry.id);
  return (
    <article className="sticker flex snap-start flex-col">
      <ResultFrame item={item} image={image} compact className="m-2 mb-0 aspect-[3/4] sm:m-3 sm:mb-0 sm:max-h-[58dvh]" />
      <div className="flex flex-1 flex-col gap-1 px-3 pb-3 pt-2 sm:px-4 sm:pb-4">
        <ClubTitle item={item} />
        <ListingLine item={item} />
        <WhoWhen item={item} />
      </div>
    </article>
  );
}
