import seed from "@/data/listings.json";

export type Era = "1980s" | "1990s" | "2000s";
export type Size = "XS" | "S" | "M" | "L" | "XL" | "XXL";
export type Condition = "Fair" | "Good" | "Very good" | "Excellent";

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
}

export const listings = seed as Listing[];

export function getListing(id: string): Listing | undefined {
  return listings.find((l) => l.id === id);
}
