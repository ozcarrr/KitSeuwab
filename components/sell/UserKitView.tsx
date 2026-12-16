"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { KitFacts, KitHeading, KitPrice, KitStory, SellerCard } from "@/components/kit/KitDetails";
import { btnDark, btnSecondary, type DemoModelView } from "@/components/tryon/shared";
import { TryOnPanel } from "@/components/tryon/TryOnPanel";
import { updateUserListing, useUserListings } from "@/lib/sell/store";
import type { UserListing } from "@/lib/sell/types";
import { useGarmentPhoto } from "@/lib/sell/useGarmentPhoto";
import { Gallery } from "./Gallery";

/** Reads ?id= (inside <Suspense>) and renders a listing made in this browser. */
export function UserKitView({ models }: { models: DemoModelView[] }) {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const isNew = params.get("new") === "1";
  const listings = useUserListings();

  if (listings === null) return <KitPageSkeleton />; // hydrating: storage not read yet
  const listing = listings.find((l) => l.id === id);
  if (!listing) return <NotHere />;
  return <KitView key={listing.id} listing={listing} models={models} isNew={isNew} />;
}

function KitView({ listing, models, isNew }: { listing: UserListing; models: DemoModelView[]; isNew: boolean }) {
  const sold = listing.status === "sold";
  // Show the banner once: keep it for this visit, but drop ?new=1 so a reload doesn't repeat it.
  const [showBanner] = useState(isNew);
  useEffect(() => {
    if (!isNew) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("new");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [isNew]);
  return (
    <>
      {showBanner && !sold && <LiveBanner />}
      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
        <Gallery listing={listing} />

        <div className="flex flex-col gap-6">
          <KitHeading listing={listing} />

          <KitPrice price={listing.price} />

          <KitFacts listing={listing} />

          {sold ? <SoldBox listing={listing} /> : <UserTryOn listing={listing} models={models} />}

          <KitStory story={listing.story} keepLines />

          <SellerCard listing={listing} note="Listed from this browser" />

          <p className="text-sm text-ink-soft">
            This listing is saved in this browser only (demo), so other people can&apos;t see it.{" "}
            <Link href="/sell#your-listings" className="font-medium text-teal underline underline-offset-4">
              Manage your listings
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}

function UserTryOn({ listing, models }: { listing: UserListing; models: DemoModelView[] }) {
  const front = useGarmentPhoto(listing.photoIds[0]);
  if (front.status === "loading") {
    return <div className="h-40 rounded-xl bg-ink/90" aria-hidden="true" />;
  }
  if (front.status === "missing") {
    return (
      <div className="rounded-xl border-[1.5px] border-ink/15 bg-card p-5 text-sm">
        <p className="font-semibold">Try-on is off for this kit</p>
        <p className="mt-1 text-ink-soft">
          Its photos aren&apos;t in this browser any more (browser data may have been cleared), so there&apos;s
          nothing to try on.
        </p>
      </div>
    );
  }
  return (
    <TryOnPanel
      kit={{
        id: listing.id,
        year: listing.year,
        clubNameOriginal: listing.clubNameOriginal,
        clubNameLatin: listing.clubNameLatin,
        languageTag: listing.languageTag,
        garmentImage: "",
        hasImage: true,
        art: listing.art,
        garment: { blob: front.blob, title: listing.title },
        imageUrl: front.url,
      }}
      models={models}
    />
  );
}

function SoldBox({ listing }: { listing: UserListing }) {
  return (
    <div className="rounded-xl border-2 border-stamp/60 bg-card p-5">
      <p className="font-display text-xl font-bold uppercase text-stamp">Sold</p>
      <p className="mt-1 text-sm text-ink-soft">
        This kit is off the catalog, and try-on is off while it&apos;s sold. Changed your mind?
      </p>
      <button
        type="button"
        className={`${btnSecondary} mt-3`}
        onClick={() => updateUserListing(listing.id, { status: "active" })}
      >
        Relist this kit
      </button>
    </div>
  );
}

function LiveBanner() {
  const ref = useRef<HTMLDivElement>(null);
  // Arriving from the sell form: put keyboard and screen-reader focus on the good news.
  useEffect(() => ref.current?.focus(), []);
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="status"
      className="mb-6 flex items-center gap-3 rounded-xl bg-teal p-4 text-paper outline-none focus-visible:outline-3 focus-visible:outline-mustard"
    >
      <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-paper/15 text-lg">
        ✓
      </span>
      <p>
        <strong className="font-semibold">Your kit is live, try it on!</strong>{" "}
        <span className="text-paper/85">It&apos;s in the catalog on this browser.</span>
      </p>
    </div>
  );
}

function NotHere() {
  return (
    <div className="sticker mx-auto flex max-w-xl flex-col items-center gap-3 px-6 py-14 text-center">
      <div
        aria-hidden="true"
        className="grid h-20 w-16 place-items-center rounded-lg border-2 border-dashed border-ink/25 font-display text-2xl text-ink/30"
      >
        ?
      </div>
      <h1 className="font-display text-2xl font-bold uppercase tracking-wide">Kit not found here</h1>
      <p className="text-ink-soft">
        This listing only exists in the browser that created it. If you made it here, your browser data may have
        been cleared, or the listing was removed.
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <Link href="/" className={btnDark}>
          Browse the catalog
        </Link>
        <Link href="/sell" className={btnSecondary}>
          Sell a kit
        </Link>
      </div>
    </div>
  );
}

export function KitPageSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12" aria-busy="true">
      <div className="sticker aspect-square bg-paper-deep/60" />
      <div className="flex flex-col gap-4">
        <div className="h-5 w-40 rounded bg-ink/10" />
        <div className="h-10 w-3/4 rounded bg-ink/10" />
        <div className="h-10 w-24 rounded bg-ink/10" />
        <p className="sr-only">Loading the kit…</p>
      </div>
    </div>
  );
}
