import { Suspense } from "react";
import { Catalog } from "@/components/catalog/Catalog";
import { CatalogGrid } from "@/components/catalog/CatalogGrid";
import { HeroStats } from "@/components/HeroStats";
import { HowItWorks } from "@/components/HowItWorks";
import { ListingCard } from "@/components/ListingCard";
import { catalogItems } from "@/lib/catalog";
import { countries, listings } from "@/lib/listings";

export default function Home() {
  const items = catalogItems();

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
        <HeroStats seedCount={items.length} seedCountries={countries(listings)} />
      </section>

      <HowItWorks />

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
