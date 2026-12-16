/**
 * P4 CONTRACT for the sell flow (seller listings created in the browser).
 * Browser-safe: no server imports. Change it only through the orchestrator.
 *
 * Privacy/$0 story: user listings never reach our server except as the
 * garment bytes of a try-on request. Metadata lives in localStorage, photos in
 * IndexedDB, so a listing is "live" on the device that created it (demo: no
 * accounts, no database). The UI must say so honestly.
 */
import type { Condition, Era, KitArt, KitPattern, Listing, Size } from "@/lib/listings";

/** Every user listing id starts with this, so it can never collide with a seed id. */
export const USER_ID_PREFIX = "u-";

/** localStorage keys (JSON). */
export const USER_LISTINGS_KEY = "kitseuwab.listings.v1"; // UserListing[] newest first
export const SELLER_KEY = "kitseuwab.seller.v1"; // SellerProfile

/**
 * IndexedDB: db "kitseuwab" moves to version 2 and gains the store "garments"
 * (key = photo id, value = prepared JPEG Blob). The "results" store (locker) is
 * kept as is. One shared opener in lib/idb.ts serves both stores.
 */
export const GARMENT_STORE = "garments";

export const MAX_PHOTOS = 4; // photo 0 is the FRONT shot and is the one used for try-on
export const PRICE_MIN = 5;
export const PRICE_MAX = 2000;
/** The catalog's eras are 1980s–2000s (ERAS in lib/listings.ts), so years outside are rejected. */
export const YEAR_MIN = 1980;
export const YEAR_MAX = 2009;
export const NAME_MAX = 80;
export const STORY_MAX = 600;
export const NICKNAME_RE = /^[A-Za-z0-9_.-]{3,24}$/;

/** Named swatches: the seller picks colours by name so the try-on title reads naturally. */
export const KIT_COLOURS = [
  { id: "white", label: "White", hex: "#f4f1ea" },
  { id: "black", label: "Black", hex: "#1d1d1f" },
  { id: "navy", label: "Navy", hex: "#1f2f57" },
  { id: "royal-blue", label: "Royal blue", hex: "#2350b8" },
  { id: "sky-blue", label: "Sky blue", hex: "#7cb7e3" },
  { id: "teal", label: "Teal", hex: "#1f6f78" },
  { id: "green", label: "Green", hex: "#2e7d43" },
  { id: "yellow", label: "Yellow", hex: "#f0c419" },
  { id: "orange", label: "Orange", hex: "#e8742a" },
  { id: "red", label: "Red", hex: "#c8312f" },
  { id: "maroon", label: "Maroon", hex: "#6e1f2e" },
  { id: "purple", label: "Purple", hex: "#5b3a8c" },
] as const;
export type KitColour = (typeof KIT_COLOURS)[number]["id"];

/** Pattern wording for the try-on title. Keys are the existing KitPattern values. */
export const PATTERN_WORDS: Record<KitPattern, string> = {
  plain: "plain",
  sash: "with a diagonal sash",
  stripes: "with vertical stripes",
  pinstripes: "with pinstripes",
  band: "with a chest band",
  panels: "with side panels",
  geo: "with a geometric print",
  ringer: "with contrast collar and cuffs",
};

/** Original-script languages offered in the form ("other" lets the seller type a BCP 47 tag). */
export const LANGUAGE_OPTIONS = [
  { tag: "ja", label: "Japanese" },
  { tag: "ko", label: "Korean" },
  { tag: "zh", label: "Chinese" },
  { tag: "ar", label: "Arabic" },
  { tag: "he", label: "Hebrew" },
  { tag: "el", label: "Greek" },
  { tag: "ru", label: "Russian" },
  { tag: "uk", label: "Ukrainian" },
  { tag: "sr", label: "Serbian" },
  { tag: "bg", label: "Bulgarian" },
  { tag: "ka", label: "Georgian" },
  { tag: "hy", label: "Armenian" },
  { tag: "th", label: "Thai" },
  { tag: "hi", label: "Hindi" },
  { tag: "fa", label: "Persian" },
  { tag: "tr", label: "Turkish" },
  { tag: "de", label: "German" },
  { tag: "es", label: "Spanish" },
  { tag: "pt", label: "Portuguese" },
  { tag: "fr", label: "French" },
  { tag: "it", label: "Italian" },
  { tag: "nl", label: "Dutch" },
  { tag: "pl", label: "Polish" },
  { tag: "en", label: "English" },
] as const;

export interface SellerProfile {
  nickname: string; // NICKNAME_RE, shown as @nickname, no auth
  city: string; // ≤40 chars
}

/**
 * A listing created in this browser. It is a full Listing (so filterListings,
 * ClubName, ConditionMeter etc. work unchanged) plus local-only fields.
 * - id: USER_ID_PREFIX + crypto.randomUUID()
 * - garmentImage: "" (never a /public path; the photo is in IndexedDB)
 * - title: composeTryOnTitle(...) at save time, ≤120 chars
 * - art: base = primary colour hex, accent = secondary hex, pattern, sleeves
 *   (drawn fallback if the photo blob is missing, e.g. storage was cleared)
 * - currency: "USD"
 * - seller: the SellerProfile at save time
 */
export interface UserListing extends Listing {
  source: "user";
  /** IndexedDB keys in GARMENT_STORE; [0] = front shot used for try-on. 1..MAX_PHOTOS. */
  photoIds: string[];
  colours: { primary: KitColour; secondary: KitColour | null };
  status: "active" | "sold";
  /** Seller confirmed: owns the kit, took the photos, no people in them. */
  attested: true;
  createdAt: string;
  updatedAt: string;
}

/** What the form produces; the store fills in id, garmentImage, title, art, seller, timestamps. */
export interface ListingDraft {
  clubNameOriginal: string;
  clubNameLatin: string;
  languageTag: string;
  country: string;
  year: number;
  era: Era; // derived from year in the form, kept explicit for filters
  size: Size;
  condition: Condition;
  price: number;
  story: string;
  colours: { primary: KitColour; secondary: KitColour | null };
  pattern: KitPattern;
  sleeves: KitArt["sleeves"];
  /** Already prepared by prepareGarmentPhoto (JPEG, EXIF stripped). [0] = front. */
  photos: Blob[];
  attested: true;
}

/**
 * lib/sell/store.ts exports (browser-only, fail soft unless noted):
 *   getSeller(): SellerProfile | null
 *   saveSeller(p: SellerProfile): void
 *   listUserListings(): UserListing[]                       // newest first; [] on SSR/parse error
 *   getUserListing(id: string): UserListing | undefined
 *   createUserListing(d: ListingDraft, seller: SellerProfile): Promise<UserListing>   // throws on quota/IDB failure, cleans up partial blobs
 *   updateUserListing(id, patch: Partial<Pick<UserListing,"price"|"story"|"condition"|"status">>): UserListing | undefined
 *   removeUserListing(id: string): Promise<void>            // also deletes its blobs
 *   getGarmentBlob(photoId: string): Promise<Blob | null>
 *   useUserListings(): UserListing[] | null                 // useSyncExternalStore; null until hydrated; updates across tabs ("storage" event) and same tab (custom event)
 *   isUserListingId(id: string): boolean
 *   composeTryOnTitle(d: Pick<ListingDraft,"year"|"colours"|"pattern"|"sleeves">): string
 *       e.g. "1994 retro-style football jersey, teal with a white diagonal sash, short sleeves" (≤120)
 *   eraForYear(year: number): Era | null                    // 1980–1989 → "1980s" … 2000–2009 → "2000s"; else null
 *
 * lib/sell/prepare-garment.ts exports:
 *   prepareGarmentPhoto(file: File): Promise<Blob>
 *       Same pipeline as preparePersonPhoto (orientation applied, EXIF/GPS stripped, ≤1600 px,
 *       JPEG ≤4 MB, short side ≥400). Share the code; don't duplicate it.
 *
 * Try-on with a user listing (extends the P3 contract in lib/tryon/types.ts):
 *   TryOnRequest gains `garment?: { blob: Blob; title: string }`. When present, useTryOn sends
 *   form fields `garment` (file "garment.jpg") + `garmentTitle` INSTEAD of `listingId`
 *   (/api/tryon already accepts that; the server caps the title at 120 chars). `listingId`
 *   stays in the request for locker metadata only. Seed listings are unchanged.
 */
