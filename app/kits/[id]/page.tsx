import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactSeller } from "@/components/kit/ContactSeller";
import { KitFacts, KitHeading, KitPrice, KitStory, SellerCard } from "@/components/kit/KitDetails";
import { KitImage } from "@/components/KitImage";
import { ListingCard } from "@/components/ListingCard";
import { TryOnPanel } from "@/components/tryon/TryOnPanel";
import { publicFileExists } from "@/lib/assets";
import { toCatalogItem } from "@/lib/catalog";
import { demoModels } from "@/lib/demo-models";
import { formatSticker } from "@/lib/format";
import { getListing, listings } from "@/lib/listings";

export function generateStaticParams() {
  return listings.map((l) => ({ id: l.id }));
}

export async function generateMetadata(props: PageProps<"/kits/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const listing = getListing(id);
  if (!listing) return { title: "Kit not found" };
  return {
    title: `${listing.clubNameLatin} ${listing.year}`,
    description: `${listing.year} kit from ${listing.country}, size ${listing.size}, ${listing.condition.toLowerCase()} condition. Try it on before you buy.`,
  };
}

export default async function KitPage(props: PageProps<"/kits/[id]">) {
  const { id } = await props.params;
  const listing = getListing(id);
  if (!listing) notFound();
  const item = toCatalogItem(listing);

  const models = demoModels.map((m) => ({ ...m, hasImage: publicFileExists(m.image) }));

  const related = listings
    .filter((l) => l.id !== listing.id && (l.era === listing.era || l.size === listing.size))
    .slice(0, 3)
    .map(toCatalogItem);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      <nav aria-label="Breadcrumb" className="py-5 text-sm">
        <Link href="/" className="text-ink-soft underline-offset-4 hover:underline">
          ← Back to the catalog
        </Link>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
        <div className="sticker relative aspect-square overflow-hidden bg-paper-deep/60 lg:sticky lg:top-20 lg:self-start">
          <KitImage
            listing={listing}
            hasImage={item.hasImage}
            uid={`detail-${listing.id}`}
            sizes="(min-width: 1024px) 50vw, 100vw"
            priority
          />
          <span className="absolute left-4 top-4 rounded-md bg-ink px-2.5 py-1 font-mono text-sm text-paper">
            {formatSticker(item.sticker)}
          </span>
          {!item.hasImage && (
            <span className="absolute bottom-4 left-4 rounded-full bg-card/90 px-3 py-1 text-xs text-ink-soft">
              Illustration · seller photos coming soon
            </span>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <KitHeading listing={listing} />

          <div className="flex flex-col gap-3">
            <KitPrice price={listing.price} />
            <ContactSeller nickname={listing.seller.nickname} />
          </div>

          <KitFacts listing={listing} />

          <TryOnPanel
            kit={{
              id: listing.id,
              year: listing.year,
              clubNameOriginal: listing.clubNameOriginal,
              clubNameLatin: listing.clubNameLatin,
              languageTag: listing.languageTag,
              garmentImage: listing.garmentImage,
              hasImage: item.hasImage,
              art: listing.art,
            }}
            models={models}
          />

          <KitStory story={listing.story} />

          <SellerCard listing={listing} note="Demo seller" />
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="mt-16">
          <h2 id="related-heading" className="mb-5 font-display text-2xl font-bold uppercase">
            More for your album
          </h2>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <li key={r.id}>
                <ListingCard item={r} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
