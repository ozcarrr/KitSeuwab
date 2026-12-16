import type { KitArt } from "@/lib/listings";

/** The bits of a listing the try-on UI needs (serializable, passed from the server page). */
export interface TryOnKit {
  id: string;
  year: number;
  clubNameOriginal: string;
  clubNameLatin: string;
  languageTag: string;
  garmentImage: string;
  hasImage: boolean;
  art: KitArt;
}

/** A demo model with a server-checked flag telling whether its photo exists in /public. */
export interface DemoModelView {
  id: string;
  image: string;
  label: string;
  hasImage: boolean;
}

/** Who wears the kit: a demo model or the shopper's own file (with a local preview URL). */
export type ChosenPerson =
  | { kind: "preset"; modelId: string }
  | { kind: "file"; file: File; previewUrl: string };

export const btnPrimary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-mustard px-5 py-2.5 font-semibold text-ink transition-colors hover:bg-[#cf961c] disabled:cursor-not-allowed disabled:opacity-50";
export const btnSecondary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-[1.5px] border-ink/25 bg-card px-5 py-2.5 font-semibold text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-50";
export const btnDark =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 font-semibold text-paper transition-colors hover:bg-teal-deep disabled:cursor-not-allowed disabled:opacity-50";
