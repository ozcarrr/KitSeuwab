/**
 * Listings created in this browser (see the contract in ./types.ts).
 * Metadata: localStorage USER_LISTINGS_KEY (newest first). Photos: IndexedDB
 * store GARMENT_STORE via lib/idb.ts. Browser-only; everything fails soft
 * except createUserListing, which throws a seller-safe message.
 */
import { useSyncExternalStore } from "react";
import { withStore } from "@/lib/idb";
import type { Era } from "@/lib/listings";
import {
  GARMENT_STORE,
  KIT_COLOURS,
  NICKNAME_RE,
  PATTERN_WORDS,
  SELLER_KEY,
  USER_ID_PREFIX,
  USER_LISTINGS_KEY,
  YEAR_MAX,
  YEAR_MIN,
  type KitColour,
  type ListingDraft,
  type SellerProfile,
  type UserListing,
} from "./types";

/** Same-tab change signal ("storage" only fires in other tabs). */
const CHANGE_EVENT = "kitseuwab:local-change";
const TITLE_MAX = 120;

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

export function isUserListingId(id: string): boolean {
  return id.startsWith(USER_ID_PREFIX);
}

export function eraForYear(year: number): Era | null {
  if (!Number.isInteger(year) || year < YEAR_MIN || year > YEAR_MAX) return null;
  if (year < 1990) return "1980s";
  if (year < 2000) return "1990s";
  return "2000s";
}

function colour(id: KitColour) {
  return KIT_COLOURS.find((c) => c.id === id) ?? KIT_COLOURS[0];
}

/**
 * Plain-English description the try-on AI reads, e.g.
 * "1994 retro-style football jersey, teal with a white diagonal sash, short sleeves".
 */
export function composeTryOnTitle(d: Pick<ListingDraft, "year" | "colours" | "pattern" | "sleeves">): string {
  const primary = colour(d.colours.primary).label.toLowerCase();
  const secondary = d.colours.secondary ? colour(d.colours.secondary).label.toLowerCase() : null;
  let look: string;
  if (d.pattern === "plain") {
    look = secondary ? `${primary} with ${secondary} trim` : `plain ${primary}`;
  } else {
    const words = PATTERN_WORDS[d.pattern];
    let detail = words;
    if (secondary) {
      detail = d.pattern === "ringer"
        ? words.replace("contrast", secondary)
        : words.replace(/^with (an? )?/, (_m, article: string | undefined) => `with ${article ?? ""}${secondary} `);
    }
    look = `${primary} ${detail}`;
  }
  const sleeves = d.sleeves === "long" ? "long sleeves" : "short sleeves";
  return `${d.year} retro-style football jersey, ${look}, ${sleeves}`.slice(0, TITLE_MAX);
}

// ---------------------------------------------------------------------------
// localStorage
// ---------------------------------------------------------------------------

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key: string, value: string): void {
  localStorage.setItem(key, value); // throws on quota / blocked storage
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function isUserListing(v: unknown): v is UserListing {
  if (typeof v !== "object" || v === null) return false;
  const l = v as Partial<UserListing>;
  return (
    l.source === "user" &&
    typeof l.id === "string" &&
    isUserListingId(l.id) &&
    typeof l.clubNameOriginal === "string" &&
    Array.isArray(l.photoIds) &&
    l.photoIds.length > 0 &&
    (l.status === "active" || l.status === "sold")
  );
}

function parseListings(raw: string | null): UserListing[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isUserListing) : [];
  } catch {
    return [];
  }
}

function parseSeller(raw: string | null): SellerProfile | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<SellerProfile>;
    if (typeof v?.nickname === "string" && NICKNAME_RE.test(v.nickname) && typeof v.city === "string") {
      return { nickname: v.nickname, city: v.city.slice(0, 40) };
    }
  } catch {}
  return null;
}

export function listUserListings(): UserListing[] {
  if (typeof window === "undefined") return [];
  return parseListings(readRaw(USER_LISTINGS_KEY));
}

export function getUserListing(id: string): UserListing | undefined {
  return listUserListings().find((l) => l.id === id);
}

export function getSeller(): SellerProfile | null {
  if (typeof window === "undefined") return null;
  return parseSeller(readRaw(SELLER_KEY));
}

export function saveSeller(p: SellerProfile): void {
  try {
    writeRaw(SELLER_KEY, JSON.stringify({ nickname: p.nickname.trim(), city: p.city.trim().slice(0, 40) }));
  } catch {
    // Storage blocked: the profile simply isn't remembered.
  }
}

// ---------------------------------------------------------------------------
// Listings
// ---------------------------------------------------------------------------

function newId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // randomUUID needs a secure context (plain-http LAN testing on phones).
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
}

const SAVE_ERROR =
  "We couldn't save your listing in this browser. It may be in private mode or out of space. Try fewer or smaller photos.";

function secondaryFallback(primary: KitColour): string {
  // Collar and crest of the drawn fallback need some contrast when there's no second colour.
  return primary === "white" || primary === "yellow" || primary === "sky-blue" ? colour("navy").hex : colour("white").hex;
}

export async function createUserListing(d: ListingDraft, seller: SellerProfile): Promise<UserListing> {
  if (typeof window === "undefined") throw new Error(SAVE_ERROR);
  if (d.photos.length === 0) throw new Error("Add at least one photo of the kit.");

  const id = `${USER_ID_PREFIX}${newId()}`;
  const photoIds = d.photos.map((_, i) => `${id}-p${i}`);
  const now = new Date().toISOString();
  const listing: UserListing = {
    id,
    clubNameOriginal: d.clubNameOriginal.trim(),
    clubNameLatin: d.clubNameLatin.trim(),
    country: d.country.trim(),
    languageTag: d.languageTag,
    era: d.era,
    year: d.year,
    size: d.size,
    condition: d.condition,
    price: d.price,
    currency: "USD",
    story: d.story.trim(),
    garmentImage: "",
    title: composeTryOnTitle(d),
    seller: { nickname: seller.nickname, city: seller.city },
    art: {
      base: colour(d.colours.primary).hex,
      accent: d.colours.secondary ? colour(d.colours.secondary).hex : secondaryFallback(d.colours.primary),
      pattern: d.pattern,
      sleeves: d.sleeves,
    },
    source: "user",
    photoIds,
    colours: d.colours,
    status: "active",
    attested: true,
    createdAt: now,
    updatedAt: now,
  };

  // All photos in one transaction: either every blob lands or none does.
  try {
    await withStore(GARMENT_STORE, "readwrite", (s) => {
      d.photos.forEach((blob, i) => s.put(blob, photoIds[i]));
    });
  } catch {
    throw new Error(SAVE_ERROR);
  }
  try {
    writeRaw(USER_LISTINGS_KEY, JSON.stringify([listing, ...listUserListings()]));
  } catch {
    await deleteBlobs(photoIds);
    throw new Error(SAVE_ERROR);
  }
  return listing;
}

export function updateUserListing(
  id: string,
  patch: Partial<Pick<UserListing, "price" | "story" | "condition" | "status">>,
): UserListing | undefined {
  if (typeof window === "undefined") return undefined;
  const all = listUserListings();
  const i = all.findIndex((l) => l.id === id);
  if (i < 0) return undefined;
  const next: UserListing = { ...all[i], ...patch, updatedAt: new Date().toISOString() };
  all[i] = next;
  try {
    writeRaw(USER_LISTINGS_KEY, JSON.stringify(all));
  } catch {
    return undefined;
  }
  return next;
}

function deleteBlobs(photoIds: string[]): Promise<void> {
  return withStore(GARMENT_STORE, "readwrite", (s) => {
    for (const pid of photoIds) s.delete(pid);
  }).catch(() => {});
}

export async function removeUserListing(id: string): Promise<void> {
  if (typeof window === "undefined") return;
  const all = listUserListings();
  const target = all.find((l) => l.id === id);
  try {
    writeRaw(USER_LISTINGS_KEY, JSON.stringify(all.filter((l) => l.id !== id)));
  } catch {
    // Nothing more we can do; the listing stays.
    return;
  }
  if (target) await deleteBlobs(target.photoIds);
}

export async function getGarmentBlob(photoId: string): Promise<Blob | null> {
  try {
    const value = await withStore<unknown>(GARMENT_STORE, "readonly", (s) => s.get(photoId));
    return value instanceof Blob ? value : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// React bindings (useSyncExternalStore; snapshots cached by raw string so they stay stable)
// ---------------------------------------------------------------------------

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function cachedReader<T>(key: string, parse: (raw: string | null) => T): () => T {
  let lastRaw: string | null | undefined;
  let last: T;
  return () => {
    const raw = readRaw(key);
    if (raw !== lastRaw) {
      lastRaw = raw;
      last = parse(raw);
    }
    return last;
  };
}

const listingsSnapshot = cachedReader(USER_LISTINGS_KEY, parseListings);
const sellerSnapshot = cachedReader(SELLER_KEY, parseSeller);
const serverNull = () => null;

/** null until hydrated (server render and hydration), then the live list, newest first. */
export function useUserListings(): UserListing[] | null {
  return useSyncExternalStore(subscribe, listingsSnapshot, serverNull);
}

/** The remembered seller profile: undefined until hydrated, null when none is saved. */
export function useSeller(): SellerProfile | null | undefined {
  return useSyncExternalStore(subscribe, sellerSnapshot, () => undefined);
}
