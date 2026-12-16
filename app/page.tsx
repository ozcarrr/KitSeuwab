import { Suspense } from "react";
import { Catalog } from "@/components/catalog/Catalog";
import { CatalogGrid } from "@/components/catalog/CatalogGrid";
import { ListingCard } from "@/components/ListingCard";
import { catalogItems } from "@/lib/catalog";
import { listings } from "@/lib/listings";

export default function Home() {
  const items = catalogItems();
  const countryCount = new Set(listings.map((l) => l.country)).size;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      <section className="py-10 sm:py-14">
        <p className="stamp">Second life for old kits</p>
        <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold uppercase leading-[1.05] tracking-tight sm:text-6xl">
          Vintage football kits.
          <br />
          <span className="text-teal">Try them on</span> before you buy.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-ink-soft">
          Collectors sell to collectors across borders. Every kit has a free AI try-on, so you can see the fit
          on yourself before you buy. Each club keeps its name in its own language and script.
        </p>
        <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2 font-mono text-sm">
          <div className="flex gap-2">
            <dt className="text-ink-faint">Kits</dt>
            <dd className="font-semibold">{items.length}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-ink-faint">Countries</dt>
            <dd className="font-semibold">{countryCount}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-ink-faint">Try-on</dt>
            <dd className="font-semibold">on every kit</dd>
          </div>
        </dl>
      </section>

      {/* The fallback is the full, unfiltered grid, so the first paint already has every kit. */}
      <Suspense
        fallback={
          <CatalogGrid>
            {items.map((item, i) => (
              <li key={item.id}>
                <ListingCard item={item} priority={i < 4} />
              </li>
            ))}
          </CatalogGrid>
        }
      >
        <Catalog items={items} />
      </Suspense>
    </div>
  );
}
