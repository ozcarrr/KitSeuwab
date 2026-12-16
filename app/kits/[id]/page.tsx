import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClubName } from "@/components/ClubName";
import { ConditionMeter } from "@/components/ConditionMeter";
import { KitImage } from "@/components/KitImage";
import { ListingCard } from "@/components/ListingCard";
import { TryOnPanel } from "@/components/tryon/TryOnPanel";
import { publicFileExists } from "@/lib/assets";
import { toCatalogItem } from "@/lib/catalog";
import { demoModels } from "@/lib/demo-models";
import { formatPrice, formatSticker } from "@/lib/format";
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
          <div>
            <p className="font-mono text-sm uppercase tracking-widest text-ink-faint">
              {listing.country} · {listing.year}
            </p>
            <div className="mt-2">
              <ClubName listing={listing} as="h1" size="lg" />
            </div>
          </div>

          <p className="font-display text-4xl font-bold">{formatPrice(listing.price)}</p>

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

          <section aria-labelledby="story-heading">
            <h2 id="story-heading" className="font-display text-sm uppercase tracking-wider text-ink-soft">
              The story
            </h2>
            <p className="mt-2 text-base leading-relaxed">{listing.story}</p>
          </section>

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
                {listing.seller.city}, {listing.country} · Demo seller
              </p>
            </div>
          </section>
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
