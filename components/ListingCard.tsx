import Link from "next/link";
import { formatPrice, formatSticker } from "@/lib/format";
import type { Listing } from "@/lib/listings";
import { ClubName } from "./ClubName";
import { KitImage } from "./KitImage";
import { UserKitImage } from "./sell/UserKitImage";

export type CatalogItem = Listing & {
  hasImage: boolean;
  sticker: number;
  /** Set for listings made in this browser: their front photo lives in IndexedDB. */
  local?: { photoId: string };
};

export function listingHref(item: Pick<CatalogItem, "id" | "local">): string {
  return item.local ? `/kit?id=${encodeURIComponent(item.id)}` : `/kits/${item.id}`;
}

export function ListingCard({ item, priority }: { item: CatalogItem; priority?: boolean }) {
  return (
    <article className="sticker group flex h-full flex-col overflow-hidden motion-safe:transition-transform motion-safe:duration-150 motion-safe:hover:-translate-y-0.5 motion-safe:hover:rotate-[-0.4deg]">
      <div className="relative aspect-square bg-paper-deep/60">
        {item.local ? (
          <UserKitImage
            photoId={item.local.photoId}
            art={item.art}
            uid={`card-${item.id}`}
            alt={`Front of the ${item.year} kit`}
          />
        ) : (
          <KitImage
            listing={item}
            hasImage={item.hasImage}
            uid={`card-${item.id}`}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            priority={priority}
          />
        )}
        {item.local ? (
          <span className="absolute left-3 top-3 rounded-md bg-teal px-2 py-0.5 text-xs font-semibold text-paper">
            Your listing
          </span>
        ) : (
          <span className="absolute left-3 top-3 rounded-md bg-ink px-2 py-0.5 font-mono text-xs text-paper">
            {formatSticker(item.sticker)}
          </span>
        )}
        <span className="absolute right-3 top-3 rounded-full bg-card/90 px-2.5 py-0.5 text-xs font-semibold shadow-sm">
          {item.year}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <Link
          href={listingHref(item)}
          className="min-w-0 after:absolute after:inset-0 after:z-10 after:content-['']"
        >
          <ClubName listing={item} as="h3" />
        </Link>
        <div className="mt-auto flex items-end justify-between gap-2">
          <p className="text-sm text-ink-soft">
            {item.country} · Size <span className="font-semibold text-ink">{item.size}</span>
          </p>
          <p className="font-display text-xl font-bold">{formatPrice(item.price)}</p>
        </div>
      </div>
    </article>
  );
}
