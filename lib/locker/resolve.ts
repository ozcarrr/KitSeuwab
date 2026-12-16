/**
 * Turns a stored LockerEntry into a display-ready LockerItem (browser-safe, pure).
 * The listing may be gone (sold, removed, or made on another device), so every
 * field falls back to what the entry itself remembers.
 */
import { getDemoModel } from "@/lib/demo-models";
import { getListing } from "@/lib/listings";
import type { UserListing } from "@/lib/sell/types";
import type { LockerEntry, LockerItem } from "./types";

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);

export function personLabel(personRef: string): string {
  if (personRef.startsWith("preset:")) {
    const model = getDemoModel(personRef.slice("preset:".length));
    return model ? model.label : "Fictional AI-generated demo model";
  }
  return "Your photo";
}

export function resolveLockerItem(entry: LockerEntry, userListings: UserListing[]): LockerItem {
  const seed = getListing(entry.listingId);
  const mine = seed ? undefined : userListings.find((l) => l.id === entry.listingId);
  const listing = seed ?? mine;

  const clubNameOriginal = listing?.clubNameOriginal ?? str(entry.clubNameOriginal) ?? "Saved kit";
  const latin = listing?.clubNameLatin ?? str(entry.clubNameLatin);
  const year = listing?.year ?? (typeof entry.year === "number" && Number.isInteger(entry.year) ? entry.year : null);

  let href: string | null = null;
  let listingStatus: LockerItem["listingStatus"] = "gone";
  if (seed) {
    href = `/kits/${seed.id}`;
    listingStatus = "available";
  } else if (mine) {
    // A sold listing keeps its page (it says Sold and offers Relist to its seller).
    href = `/kit?id=${encodeURIComponent(mine.id)}`;
    listingStatus = mine.status === "sold" ? "sold" : "available";
  }

  return {
    entry,
    clubNameOriginal,
    clubNameLatin: latin && latin !== clubNameOriginal ? latin : null,
    languageTag: listing?.languageTag ?? str(entry.languageTag) ?? "und",
    year,
    href,
    listingStatus,
    price: listing && listingStatus === "available" ? listing.price : null,
    personLabel: personLabel(entry.personRef ?? "upload"),
  };
}

/** Plain-text title, e.g. "Shiokaze United 1994" (romanization when there is one). */
export function itemTitle(item: LockerItem): string {
  return [item.clubNameLatin ?? item.clubNameOriginal, item.year].filter(Boolean).join(" ");
}

/** Alt text for a result image: always says it's an AI-generated preview. */
export function itemAlt(item: LockerItem): string {
  const kit = item.entry.kitTitle ? ` (${item.entry.kitTitle})` : "";
  const who = item.personLabel === "Your photo" ? "the person in your photo" : item.personLabel.replace(/^Fictional/, "a fictional");
  return `AI-generated try-on preview: the ${itemTitle(item)} kit${kit} on ${who}`;
}

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/svg+xml": "svg",
};

/** File extension for a stored result, from its MIME type or (if missing) its first bytes. */
export async function extensionFor(blob: Blob): Promise<string> {
  const known = EXT[blob.type.split(";")[0].trim()];
  if (known) return known;
  try {
    const head = new Uint8Array(await blob.slice(0, 64).arrayBuffer());
    if (head[0] === 0xff && head[1] === 0xd8) return "jpg";
    if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) return "png";
    const ascii = new TextDecoder().decode(head);
    if (ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP") return "webp";
    if (/^\s*(<\?xml|<svg)/i.test(ascii)) return "svg";
  } catch {}
  return "img";
}

export function originalFilename(item: LockerItem, ext: string): string {
  return `kitseuwab-${item.entry.listingId}-tryon-${item.entry.id.slice(0, 12)}.${ext}`.replace(/[^\w.-]+/g, "-");
}
