/**
 * P5 CONTRACT for the locker page (saved try-ons, compare, share card).
 * Browser-safe: no server imports. Change it only through the orchestrator.
 *
 * Storage is unchanged from P3: metadata in localStorage "kitseuwab.locker.v1"
 * (LockerEntry[] in lib/tryon/types.ts), result bytes in IndexedDB
 * "kitseuwab"/"results" keyed by entry id, stored exactly as received (the
 * Clothsy XMP AI label lives inside them). Nothing leaves the device.
 */
import type { LockerEntry } from "@/lib/tryon/types";

/**
 * LockerEntry gains OPTIONAL display fields (old entries lack them; always
 * fall back to resolving listingId against seed + this browser's user listings,
 * then to clubNameOriginal alone). saveToLocker fills them from now on:
 *   clubNameLatin?: string
 *   year?: number
 *   kitTitle?: string   // the listing's try-on title, for alt text
 * Add them to LockerEntry in lib/tryon/types.ts and to the SuccessView save call.
 */

/** Resolved, display-ready view of an entry (listing may be gone: sold/removed/other device). */
export interface LockerItem {
  entry: LockerEntry;
  clubNameOriginal: string;
  clubNameLatin: string | null;
  languageTag: string;
  year: number | null;
  /** "/kits/<id>" for seed, "/kit?id=<id>" for this browser's listings, null when gone. */
  href: string | null;
  listingStatus: "available" | "sold" | "gone";
  /** USD price while the listing is still available (compare view), else null. Added in P5 build. */
  price: number | null;
  /** e.g. "Fictional demo model B" or "Your photo". Never shows or stores the photo itself. */
  personLabel: string;
}

/** Compare view: 2 or 3 entries, ids in the URL so the view survives reloads. */
export const COMPARE_PARAM = "compare"; // /locker?compare=<id>,<id>[,<id>]
export const COMPARE_MIN = 2;
export const COMPARE_MAX = 3;

/** Share card: canvas → PNG. Portrait for chats/stories. */
export const SHARE_CARD = { width: 1080, height: 1350 } as const;

/**
 * IPTC digital source type for AI-generated composites. The share card is a
 * re-encode, so Clothsy's original XMP block is lost; we write our own XMP
 * packet into the PNG (iTXt chunk, keyword "XML:com.adobe.xmp", per the XMP
 * spec part 3) declaring this source type, AND burn a visible "AI-generated"
 * badge into the pixels. This is standard metadata, not a Clothsy API field.
 */
export const IPTC_AI_SOURCE_TYPE =
  "http://cv.iptc.org/newscodes/digitalsourcetype/compositeWithTrainedAlgorithmicMedia";

/**
 * Exports:
 *
 * lib/tryon/locker.ts (extend, keep existing functions and fail-soft behaviour):
 *   useLocker(): LockerEntry[] | null      // useSyncExternalStore, null until hydrated, cached snapshot by raw string,
 *                                          // updates on "storage" (other tabs) + a same-tab custom event fired by save/remove/clear
 *   clearLocker(): Promise<void>           // all metadata + all blobs in "results"
 *
 * lib/locker/resolve.ts:
 *   resolveLockerItem(entry: LockerEntry, userListings: UserListing[]): LockerItem
 *
 * lib/locker/share-card.ts (browser only):
 *   renderShareCard(item: LockerItem, result: Blob): Promise<Blob>
 *       PNG SHARE_CARD size, sticker-album look: the result image (contain, never cropped through the
 *       person), club name in original script (correct font fallback, RTL for Arabic/Hebrew via
 *       ctx.direction) + romanization + year, "KitSeuwab" wordmark, a large non-removable
 *       "AI-generated try-on" badge, and a small line "Preview made with AI. Not a photo of the real kit
 *       being worn." Mock results keep their MOCK watermark (it is in the image). Must work with JPEG,
 *       PNG and the mock SVG blob (draw via an <img> from an object URL; handle decode failure with a
 *       friendly error). Then insertXmpIntoPng.
 *   insertXmpIntoPng(png: Uint8Array, xmp: string): Uint8Array   // iTXt chunk right after IHDR, correct CRC-32 (pure TS)
 *   buildAiXmp(): string                                         // packet with Iptc4xmpExt:DigitalSourceType = IPTC_AI_SOURCE_TYPE,
 *                                                                //   dc:description "AI-generated virtual try-on preview", xmp:CreatorTool "KitSeuwab share card"
 *   shareOrDownload(blob: Blob, filename: string, text: string): Promise<"shared" | "downloaded" | "cancelled">
 *       navigator.share({files}) when navigator.canShare({files}) is true, else download via <a download>.
 */
export type { LockerEntry };
