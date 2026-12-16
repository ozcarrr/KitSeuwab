"use client";

import Link from "next/link";
import { useState } from "react";
import { ClubName } from "@/components/ClubName";
import { AiBadge } from "@/components/tryon/AiBadge";
import { formatPrice } from "@/lib/format";
import { itemAlt, itemTitle } from "@/lib/locker/resolve";
import type { LockerItem } from "@/lib/locker/types";
import type { ResultImage } from "./useResultImage";

export const btnSmall =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border-[1.5px] border-ink/25 bg-card px-3 text-sm font-semibold text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-50";
export const btnDanger =
  "inline-flex min-h-11 items-center justify-center rounded-full border-[1.5px] border-stamp bg-stamp px-4 text-sm font-semibold text-paper hover:bg-[#962f27] disabled:opacity-50";

const dateFmt = new Intl.DateTimeFormat("en", { dateStyle: "medium" });
export function savedOn(item: LockerItem): string {
  const d = new Date(item.entry.createdAt);
  return Number.isNaN(d.getTime()) ? "" : dateFmt.format(d);
}

export function ClubTitle({ item, as = "h3" }: { item: LockerItem; as?: "h2" | "h3" | "p" }) {
  return (
    <ClubName
      as={as}
      listing={{
        clubNameOriginal: item.clubNameOriginal,
        clubNameLatin: item.clubNameLatin ?? item.clubNameOriginal,
        languageTag: item.languageTag,
      }}
    />
  );
}

/** The result image (contain, never cropped) with its permanent AI badge, or a placeholder. */
export function ResultFrame({
  item,
  image,
  className = "",
  compact = false,
  onOpen,
}: {
  item: LockerItem;
  image: ResultImage;
  className?: string;
  /** Small frames on phones: a slightly smaller (still readable) badge. */
  compact?: boolean;
  /** Makes the image a button that opens the large view. */
  onOpen?: () => void;
}) {
  const mock = item.entry.mode === "mock";
  const demo = item.entry.mode === "demo";
  // A stored blob that can't be decoded (corrupt bytes) is shown like a missing one, not as a broken image.
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const broken = image.status === "ready" && brokenUrl === image.url;
  return (
    <div className={`relative overflow-hidden rounded-lg bg-paper-deep/70 ${className}`}>
      {image.status === "ready" && !broken ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob: URL */}
          <img src={image.url} onError={() => setBrokenUrl(image.url)} alt={itemAlt(item)} className="absolute inset-0 h-full w-full object-contain" draggable={false} />
          {onOpen && (
            <button
              type="button"
              onClick={onOpen}
              className="absolute inset-0 rounded-lg focus-visible:outline-offset-[-3px]"
              aria-label={`View larger: ${itemTitle(item)}`}
            />
          )}
          <AiBadge
            className={`pointer-events-none absolute bottom-2 right-2 whitespace-nowrap ${compact ? "origin-bottom-right max-sm:scale-[0.8]" : ""}`}
          />
        </>
      ) : image.status === "missing" || broken ? (
        <div className="absolute inset-0 m-2 flex flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-ink/25 p-2 text-center sm:m-3 sm:gap-2 sm:p-4">
          <span aria-hidden="true" className="font-display text-3xl text-ink/30">?</span>
          <p className="text-sm font-semibold">{broken ? "Image can\u2019t be shown" : "Image missing"}</p>
          <p className="text-xs text-ink-soft">
            {broken ? "The saved file is damaged." : "It\u2019s not on this device any more."} You can remove this entry.
          </p>
        </div>
      ) : (
        <div className="absolute inset-0 animate-pulse bg-ink/5" aria-hidden="true" />
      )}
      {(mock || demo) && image.status !== "missing" && !broken && (
        <span
          className={`pointer-events-none absolute left-2 top-2 z-10 rounded-full bg-card/95 px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider ${
            mock ? "text-stamp" : "text-teal-deep"
          }`}
        >
          {mock ? "Mock" : "Pre-generated"}
        </span>
      )}
    </div>
  );
}

/** Year, listing state (price or Sold / No longer listed) and a link to the kit. */
export function ListingLine({ item, showPrice = true }: { item: LockerItem; showPrice?: boolean }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft">
      {item.year && <span>{item.year}</span>}
      {item.listingStatus === "available" ? (
        <>
          {showPrice && item.price !== null && <span className="font-semibold text-ink">{formatPrice(item.price)}</span>}
          {item.href && (
            <Link href={item.href} className="inline-flex min-h-11 items-center font-semibold text-teal underline-offset-4 hover:underline">
              View kit<span className="sr-only">: {itemTitle(item)}</span>&nbsp;→
            </Link>
          )}
        </>
      ) : item.listingStatus === "sold" ? (
        <>
          <span className="font-semibold text-stamp">Sold</span>
          {item.href && (
            <Link href={item.href} className="inline-flex min-h-11 items-center text-teal underline-offset-4 hover:underline">
              Listing<span className="sr-only">: {itemTitle(item)}</span>&nbsp;→
            </Link>
          )}
        </>
      ) : (
        <span className="inline-flex min-h-11 items-center font-semibold text-ink-faint">No longer listed</span>
      )}
    </p>
  );
}

export function WhoWhen({ item }: { item: LockerItem }) {
  return (
    <p className="text-xs text-ink-faint">
      On {item.personLabel === "Your photo" ? "your photo (not saved)" : item.personLabel.replace(/^Fictional/, "a fictional")}
      {savedOn(item) && <> · Saved {savedOn(item)}</>}
      {item.entry.mode === "mock" && <> · Mock result, no credits used</>}
      {item.entry.mode === "demo" && <> · Pre-generated demo result, no credits used</>}
    </p>
  );
}
