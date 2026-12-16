"use client";

import { useState } from "react";
import type { UserListing } from "@/lib/sell/types";
import { UserKitImage } from "./UserKitImage";

/** Big photo plus thumbnails. Photo 1 is the front shot used for try-on. */
export function Gallery({ listing }: { listing: UserListing }) {
  const [index, setIndex] = useState(0);
  const ids = listing.photoIds;
  const current = Math.min(index, ids.length - 1);
  const sold = listing.status === "sold";

  return (
    <div className="flex flex-col gap-3 lg:sticky lg:top-20 lg:self-start">
      <div className="sticker relative aspect-square overflow-hidden bg-paper-deep/60">
        <UserKitImage
          key={ids[current]}
          photoId={ids[current]}
          art={listing.art}
          uid={`detail-${listing.id}-${current}`}
          alt={current === 0 ? `Front of the ${listing.year} kit` : `Photo ${current + 1} of the ${listing.year} kit`}
        />
        <span className="absolute left-4 top-4 rounded-md bg-teal px-2.5 py-1 text-sm font-semibold text-paper">
          Your listing
        </span>
        {current === 0 && (
          <span className="absolute bottom-4 left-4 rounded-full bg-card/90 px-3 py-1 text-xs text-ink-soft">
            Front · used for try-on
          </span>
        )}
        {sold && (
          <span className="stamp absolute right-4 top-4 bg-card/90 px-3 py-1 text-2xl">Sold</span>
        )}
      </div>
      {ids.length > 1 && (
        <ul className="flex gap-2" aria-label="Photos">
          {ids.map((id, i) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-pressed={i === current}
                aria-label={`Show photo ${i + 1} of ${ids.length}${i === 0 ? " (front)" : ""}`}
                className="relative block h-16 w-16 overflow-hidden rounded-lg border-2 border-ink/15 bg-paper-deep/60 aria-pressed:border-teal sm:h-20 sm:w-20"
              >
                <UserKitImage photoId={id} art={listing.art} uid={`thumb-${listing.id}-${i}`} alt="" fit="cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
