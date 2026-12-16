"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ClubName } from "@/components/ClubName";
import { listingHref } from "@/components/ListingCard";
import { formatPrice } from "@/lib/format";
import { removeUserListing, updateUserListing, useUserListings } from "@/lib/sell/store";
import type { UserListing } from "@/lib/sell/types";
import { UserKitImage } from "./UserKitImage";

const btn =
  "inline-flex min-h-11 items-center justify-center rounded-full border-[1.5px] border-ink/25 bg-card px-4 text-sm font-semibold hover:border-ink disabled:opacity-50";

/** Listings made in this browser, with sold / relist / remove. */
export function YourListings() {
  const listings = useUserListings();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [status, setStatus] = useState("");

  return (
    <section id="your-listings" aria-labelledby="your-listings-title" className="scroll-mt-20">
      <h2
        id="your-listings-title"
        ref={headingRef}
        tabIndex={-1}
        className="font-display text-2xl font-bold uppercase outline-none"
      >
        Your listings
      </h2>
      <p className="mt-1 text-sm text-ink-soft">Only on this browser. Sold kits leave the catalog but stay here.</p>
      <p role="status" className="sr-only">
        {status}
      </p>

      {listings === null ? (
        <p className="mt-4 text-sm text-ink-faint">Loading…</p>
      ) : listings.length === 0 ? (
        <div className="sticker mt-4 flex flex-col items-center gap-2 px-6 py-10 text-center">
          <div
            aria-hidden="true"
            className="grid h-16 w-12 place-items-center rounded-lg border-2 border-dashed border-ink/25 font-display text-xl text-ink/30"
          >
            +
          </div>
          <p className="font-display text-lg uppercase tracking-wide">No kits listed yet</p>
          <p className="max-w-sm text-sm text-ink-soft">Kits you publish from this browser will show up here.</p>
        </div>
      ) : (
        <ul className="mt-4 grid gap-3">
          {listings.map((l) => (
            <Row
              key={l.id}
              listing={l}
              onStatus={setStatus}
              onRemoved={() => {
                setStatus("Listing removed.");
                headingRef.current?.focus();
              }}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function Row({
  listing,
  onStatus,
  onRemoved,
}: {
  listing: UserListing;
  onStatus: (s: string) => void;
  onRemoved: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const sold = listing.status === "sold";
  const keepRef = useRef<HTMLButtonElement>(null);

  function toggleSold() {
    const next = updateUserListing(listing.id, { status: sold ? "active" : "sold" });
    onStatus(
      next
        ? next.status === "sold"
          ? "Marked as sold. It's no longer in the catalog."
          : "Relisted. It's back in the catalog."
        : "That didn't save. Please try again.",
    );
  }

  async function remove() {
    setBusy(true);
    await removeUserListing(listing.id);
    onRemoved();
  }

  return (
    <li className="sticker flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-paper-deep/60">
          <UserKitImage photoId={listing.photoIds[0]} art={listing.art} uid={`mine-${listing.id}`} alt="" fit="cover" />
          {sold && (
            <span className="absolute inset-x-0 bottom-0 bg-stamp py-0.5 text-center font-display text-xs uppercase tracking-wider text-paper">
              Sold
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <Link href={listingHref({ id: listing.id, local: { photoId: listing.photoIds[0] } })} className="hover:underline">
            <ClubName listing={listing} as="h3" />
          </Link>
          <p className="text-sm text-ink-soft">
            {listing.year} · Size {listing.size} · {formatPrice(listing.price)}
            {sold ? (
              <span className="ml-2 font-semibold text-stamp">Sold</span>
            ) : (
              <span className="ml-2 font-semibold text-teal">Live</span>
            )}
          </p>
        </div>
      </div>

      {confirming ? (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Confirm removal">
          <p className="w-full text-sm font-medium sm:w-auto">Remove it and its photos for good?</p>
          <button
            type="button"
            className={`${btn} border-stamp bg-stamp text-paper hover:border-stamp hover:bg-[#962f27]`}
            onClick={remove}
            disabled={busy}
          >
            Yes, remove
          </button>
          <button
            ref={keepRef}
            type="button"
            className={btn}
            onClick={() => setConfirming(false)}
            disabled={busy}
          >
            Keep it
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn} onClick={toggleSold}>
            {sold ? "Relist" : "Mark as sold"}
            <span className="sr-only">: {listing.clubNameLatin} {listing.year}</span>
          </button>
          <button
            type="button"
            className={btn}
            onClick={() => {
              setConfirming(true);
              requestAnimationFrame(() => keepRef.current?.focus());
            }}
          >
            Remove<span className="sr-only">: {listing.clubNameLatin} {listing.year}</span>
          </button>
        </div>
      )}
    </li>
  );
}
