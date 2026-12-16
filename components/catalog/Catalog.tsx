"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  ERAS,
  PRICE_BANDS,
  SIZES,
  SORTS,
  activeFilterCount,
  countries as countriesOf,
  filterListings,
  filtersFromParams,
  filtersToParams,
  type Filters,
} from "@/lib/listings";
import { useUserListings } from "@/lib/sell/store";
import type { UserListing } from "@/lib/sell/types";
import { ListingCard, type CatalogItem } from "../ListingCard";
import { CatalogGrid } from "./CatalogGrid";

function toLocalItem(l: UserListing): CatalogItem {
  return { ...l, hasImage: false, sticker: 0, local: { photoId: l.photoIds[0] } };
}

export function Catalog({ items: seedItems }: { items: CatalogItem[] }) {
  // Listings made in this browser join after hydration (the server fallback stays seed-only).
  // Sold ones stay out of the catalog; the seller still sees them under "Your listings".
  const userListings = useUserListings();
  const items = useMemo(() => {
    const active = (userListings ?? []).filter((l) => l.status === "active");
    return active.length ? [...seedItems, ...active.map(toLocalItem)] : seedItems;
  }, [seedItems, userListings]);

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  // URL is the source of truth; the search box keeps local state so typing stays snappy.
  const filters = useMemo(() => filtersFromParams(new URLSearchParams(searchParams.toString())), [searchParams]);
  const [query, setQuery] = useState(filters.q);
  const live: Filters = { ...filters, q: query };
  const results = filterListings(items, live); // a few dozen items: no memo needed
  const countryOptions = useMemo(() => countriesOf(items), [items]);
  const activeCount = activeFilterCount(live);

  function update(next: Partial<Filters>) {
    const qs = filtersToParams({ ...live, ...next }).toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }
  function toggle<T extends string>(list: T[], value: T): T[] {
    return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
  }
  function reset() {
    setQuery("");
    startTransition(() => router.replace(pathname, { scroll: false }));
  }

  const filterPanel = (
    <div className="grid gap-5">
      <fieldset>
        <legend className="mb-2 font-display text-sm uppercase tracking-wider text-ink-soft">Era</legend>
        <div className="flex flex-wrap gap-2">
          {ERAS.map((era) => (
            <button
              key={era}
              type="button"
              className="chip"
              aria-pressed={live.eras.includes(era)}
              onClick={() => update({ eras: toggle(live.eras, era) })}
            >
              {era}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-display text-sm uppercase tracking-wider text-ink-soft">Size</legend>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((size) => (
            <button
              key={size}
              type="button"
              className="chip min-w-11 justify-center"
              aria-pressed={live.sizes.includes(size)}
              onClick={() => update({ sizes: toggle(live.sizes, size) })}
            >
              {size}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-display text-sm uppercase tracking-wider text-ink-soft">Price</legend>
        <div className="flex flex-wrap gap-2">
          {PRICE_BANDS.map((band) => (
            <button
              key={band.id}
              type="button"
              className="chip"
              aria-pressed={live.price === band.id}
              onClick={() => update({ price: live.price === band.id ? "" : band.id })}
            >
              {band.label}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="grid gap-2">
        <span className="font-display text-sm uppercase tracking-wider text-ink-soft">Country</span>
        <select
          value={live.country}
          onChange={(e) => update({ country: e.target.value })}
          className="h-11 rounded-lg border-[1.5px] border-ink/20 bg-card px-3 text-sm"
        >
          <option value="">All countries</option>
          {countryOptions.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_1fr] lg:gap-10">
      {/* Filters: sidebar on desktop, collapsible on mobile */}
      <aside aria-label="Filters" className="lg:sticky lg:top-20 lg:self-start">
        <details className="sticker group p-4 lg:hidden">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-display uppercase tracking-wider">
            <span>
              Filters
              {activeCount > 0 && (
                <span className="ml-2 rounded-full bg-teal px-2 py-0.5 font-sans text-xs text-paper">{activeCount}</span>
              )}
            </span>
            <span aria-hidden="true" className="transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <div className="mt-4">{filterPanel}</div>
        </details>
        <div className="hidden lg:block">{filterPanel}</div>
      </aside>

      <section aria-labelledby="results-heading" className="min-w-0">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Search clubs, countries or years</span>
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                update({ q: e.target.value });
              }}
              placeholder="Search club, country or year"
              className="h-11 w-full rounded-full border-[1.5px] border-ink/20 bg-card px-5 text-sm placeholder:text-ink-faint"
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-ink-soft">Sort</span>
            <select
              value={live.sort}
              onChange={(e) => update({ sort: e.target.value as Filters["sort"] })}
              className="h-11 rounded-full border-[1.5px] border-ink/20 bg-card px-4"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="results-heading" className="text-sm text-ink-soft" aria-live="polite">
            {results.length === items.length
              ? `${items.length} kits in the album`
              : `${results.length} of ${items.length} kits`}
          </h2>
          {activeCount > 0 && (
            <button type="button" onClick={reset} className="inline-flex min-h-11 items-center text-sm font-medium text-teal underline underline-offset-4 hover:text-teal-deep">
              Clear filters
            </button>
          )}
        </div>

        {results.length > 0 ? (
          <CatalogGrid>
            {results.map((item, i) => (
              <li key={item.id}>
                <ListingCard item={item} priority={i < 4} />
              </li>
            ))}
          </CatalogGrid>
        ) : (
          <EmptyResults onReset={reset} />
        )}
      </section>
    </div>
  );
}

function EmptyResults({ onReset }: { onReset: () => void }) {
  return (
    <div className="sticker flex flex-col items-center gap-3 px-6 py-14 text-center">
      <div
        aria-hidden="true"
        className="grid h-20 w-16 place-items-center rounded-lg border-2 border-dashed border-ink/25 font-display text-2xl text-ink/30"
      >
        ?
      </div>
      <p className="font-display text-2xl font-bold uppercase tracking-wide">Empty slot in the album</p>
      <p className="max-w-sm text-sm text-ink-soft">
        No kits match these filters yet. Try another size or era, or clear the filters to see every kit.
      </p>
      <button
        type="button"
        onClick={onReset}
        className="mt-2 inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-paper hover:bg-teal-deep"
      >
        Clear filters
      </button>
    </div>
  );
}
