import "server-only";
import type { CatalogItem } from "@/components/ListingCard";
import { publicFileExists } from "./assets";
import { listings, stickerNumber, type Listing } from "./listings";

export function toCatalogItem(l: Listing): CatalogItem {
  return { ...l, hasImage: publicFileExists(l.garmentImage), sticker: stickerNumber(l.id) };
}

export function catalogItems(): CatalogItem[] {
  return listings.map(toCatalogItem);
}
