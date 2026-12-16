import seed from "@/data/listings.json";

export const ERAS = ["1980s", "1990s", "2000s"] as const;
export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export const CONDITIONS = ["Fair", "Good", "Very good", "Excellent"] as const;

export type Era = (typeof ERAS)[number];
export type Size = (typeof SIZES)[number];
export type Condition = (typeof CONDITIONS)[number];
export type KitPattern = "plain" | "sash" | "stripes" | "pinstripes" | "band" | "panels" | "geo" | "ringer";

export interface KitArt {
  base: string;
  accent: string;
  pattern: KitPattern;
  sleeves: "short" | "long";
}

export interface Listing {
  id: string;
  /** Club name in its original language and script, as displayed. */
  clubNameOriginal: string;
  /** Latin romanization, used only for search. */
  clubNameLatin: string;
  country: string;
  /** BCP 47 tag of the original name, for `lang` attributes. */
  languageTag: string;
  era: Era;
  year: number;
  size: Size;
  condition: Condition;
  price: number;
  currency: "USD";
  story: string;
  /** Path under /public. */
  garmentImage: string;
  /** Sent to Clothsy as the try-on title (≤120 chars). */
  title: string;
  seller: { nickname: string; city: string };
  /** Colours and pattern for the drawn placeholder when no photo exists. */
  art: KitArt;
}

export const listings = seed as Listing[];

export function getListing(id: string): Listing | undefined {
  return listings.find((l) => l.id === id);
}

/** Album sticker number: position in the seed catalog, 1-based. */
export function stickerNumber(id: string): number {
  return listings.findIndex((l) => l.id === id) + 1;
}

// ---------------------------------------------------------------------------
// Filtering (pure; shared by the server fallback and the client catalog)
// ---------------------------------------------------------------------------

export const PRICE_BANDS = [
  { id: "under-60", label: "Under $60", min: 0, max: 59.99 },
  { id: "60-90", label: "$60–$90", min: 60, max: 90 },
  { id: "over-90", label: "Over $90", min: 90.01, max: Infinity },
] as const;
export type PriceBand = (typeof PRICE_BANDS)[number]["id"];

export const SORTS = [
  { id: "album", label: "Album order" },
  { id: "oldest", label: "Oldest first" },
  { id: "newest", label: "Newest first" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
] as const;
export type Sort = (typeof SORTS)[number]["id"];

export interface Filters {
  q: string;
  eras: Era[];
  sizes: Size[];
  country: string; // "" = any
  price: PriceBand | ""; // "" = any
  sort: Sort;
}

export const EMPTY_FILTERS: Filters = { q: "", eras: [], sizes: [], country: "", price: "", sort: "album" };

/** Lowercase and strip diacritics, so "mare" finds "Maré" and "grun" finds "Grün". */
export function normalize(s: string): string {
  return s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

function matchesQuery(l: Listing, q: string): boolean {
  if (!q) return true;
  const haystack = normalize(
    [l.clubNameOriginal, l.clubNameLatin, l.country, l.era, String(l.year), l.seller.city].join(" "),
  );
  return normalize(q)
    .split(/\s+/)
    .every((term) => haystack.includes(term));
}

export function filterListings<T extends Listing>(items: T[], f: Filters): T[] {
  const band = PRICE_BANDS.find((b) => b.id === f.price);
  const out = items.filter(
    (l) =>
      matchesQuery(l, f.q) &&
      (f.eras.length === 0 || f.eras.includes(l.era)) &&
      (f.sizes.length === 0 || f.sizes.includes(l.size)) &&
      (!f.country || l.country === f.country) &&
      (!band || (l.price >= band.min && l.price <= band.max)),
  );
  const by: Record<Sort, ((a: T, b: T) => number) | null> = {
    album: null,
    oldest: (a, b) => a.year - b.year,
    newest: (a, b) => b.year - a.year,
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
  };
  const cmp = by[f.sort];
  return cmp ? [...out].sort(cmp) : out;
}

export function countries(items: Listing[]): string[] {
  return [...new Set(items.map((l) => l.country))].sort();
}

// URL <-> filters, so filtered views can be shared and survive reloads.
export function filtersFromParams(p: URLSearchParams): Filters {
  const list = <T extends string>(key: string, allowed: readonly T[]) =>
    (p.get(key) ?? "").split(",").filter((v): v is T => (allowed as readonly string[]).includes(v));
  const one = <T extends string>(key: string, allowed: readonly T[], fallback: T | "") => {
    const v = p.get(key) ?? "";
    return (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
  };
  return {
    q: (p.get("q") ?? "").slice(0, 80),
    eras: list("era", ERAS),
    sizes: list("size", SIZES),
    country: p.get("country") ?? "",
    price: one("price", PRICE_BANDS.map((b) => b.id), ""),
    sort: one("sort", SORTS.map((s) => s.id), "album") as Sort,
  };
}

export function filtersToParams(f: Filters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.eras.length) p.set("era", f.eras.join(","));
  if (f.sizes.length) p.set("size", f.sizes.join(","));
  if (f.country) p.set("country", f.country);
  if (f.price) p.set("price", f.price);
  if (f.sort !== "album") p.set("sort", f.sort);
  return p;
}

export function activeFilterCount(f: Filters): number {
  return (f.q ? 1 : 0) + f.eras.length + f.sizes.length + (f.country ? 1 : 0) + (f.price ? 1 : 0);
}
