import type { Listing } from "@/lib/listings";

/**
 * The club name in its original language and script. The Latin romanization
 * is only shown when it differs (it exists for search). `lang` picks the
 * right glyphs (e.g. Japanese vs Chinese), and `dir="auto"` handles Arabic.
 */
export function ClubName({
  listing,
  as: Tag = "p",
  size = "md",
}: {
  listing: Pick<Listing, "clubNameOriginal" | "clubNameLatin" | "languageTag">;
  as?: "h1" | "h2" | "h3" | "p";
  size?: "md" | "lg";
}) {
  const showLatin = listing.clubNameLatin !== listing.clubNameOriginal;
  return (
    <div className="min-w-0">
      <Tag
        lang={listing.languageTag}
        dir="auto"
        className={
          size === "lg"
            ? "text-3xl font-semibold leading-tight sm:text-4xl"
            : "line-clamp-2 text-lg font-semibold leading-snug"
        }
      >
        {listing.clubNameOriginal}
      </Tag>
      {showLatin && (
        <p
          className={`${size === "lg" ? "mt-1 text-base" : "line-clamp-1 text-xs"} text-ink-faint`}
          translate="no"
        >
          <span className="sr-only">Romanized: </span>
          {listing.clubNameLatin}
        </p>
      )}
    </div>
  );
}
