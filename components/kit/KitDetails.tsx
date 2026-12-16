import type { ReactNode } from "react";
import { ClubName } from "@/components/ClubName";
import { ConditionMeter } from "@/components/ConditionMeter";
import { formatPrice } from "@/lib/format";
import type { Listing } from "@/lib/listings";

/**
 * Building blocks of a kit page, shared by the seed page (/kits/[id], server)
 * and the page for listings made in this browser (/kit?id=, client).
 */

export function KitHeading({ listing }: { listing: Listing }) {
  return (
    <div>
      <p className="font-mono text-sm uppercase tracking-widest text-ink-faint">
        {listing.country} · {listing.year}
      </p>
      <div className="mt-2">
        <ClubName listing={listing} as="h1" size="lg" />
      </div>
    </div>
  );
}

export function KitPrice({ price }: { price: number }) {
  return <p className="font-display text-4xl font-bold">{formatPrice(price)}</p>;
}

export function KitFacts({ listing }: { listing: Listing }) {
  return (
    <dl className="grid grid-cols-2 gap-4 rounded-xl border-[1.5px] border-ink/15 bg-card/60 p-4 text-sm">
      <div>
        <dt className="text-ink-faint">Size</dt>
        <dd className="mt-0.5 text-lg font-semibold">{listing.size}</dd>
      </div>
      <div>
        <dt className="text-ink-faint">Era</dt>
        <dd className="mt-0.5 text-lg font-semibold">{listing.era}</dd>
      </div>
      <div className="col-span-2">
        <dt className="mb-1 text-ink-faint">Condition</dt>
        <dd>
          <ConditionMeter condition={listing.condition} withNote />
        </dd>
      </div>
    </dl>
  );
}

/** `keepLines` keeps the seller's line breaks (listings typed in the sell form). */
export function KitStory({ story, keepLines = false }: { story: string; keepLines?: boolean }) {
  return (
    <section aria-labelledby="story-heading">
      <h2 id="story-heading" className="font-display text-sm uppercase tracking-wider text-ink-soft">
        The story
      </h2>
      <p className={`mt-2 text-base leading-relaxed${keepLines ? " whitespace-pre-line" : ""}`}>{story}</p>
    </section>
  );
}

export function SellerCard({ listing, note }: { listing: Listing; note: ReactNode }) {
  return (
    <section aria-labelledby="seller-heading" className="sticker flex items-center gap-4 p-5">
      <div
        aria-hidden="true"
        className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-teal font-display text-lg font-bold uppercase text-paper"
      >
        {listing.seller.nickname.slice(0, 1)}
      </div>
      <div className="min-w-0">
        <h2 id="seller-heading" className="sr-only">
          Seller
        </h2>
        <p className="truncate font-semibold">@{listing.seller.nickname}</p>
        <p className="text-sm text-ink-soft">
          {listing.seller.city ? `${listing.seller.city}, ` : ""}
          {listing.country} · {note}
        </p>
      </div>
    </section>
  );
}
