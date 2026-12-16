/**
 * Absolute origin of the site, for metadata (Open Graph URLs), robots.txt and the sitemap.
 * Server-side only by use (it reads plain env vars, nothing secret).
 * Order: PUBLIC_BASE_URL (https, set in production) → Vercel's production domain → localhost.
 */
export function siteUrl(): URL {
  const fromEnv = (process.env.PUBLIC_BASE_URL ?? "").trim().replace(/\/+$/, "");
  if (/^https:\/\//.test(fromEnv)) return new URL(fromEnv);
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return new URL(`https://${vercel}`);
  return new URL(`http://localhost:${process.env.PORT ?? 3000}`);
}

export const SITE_NAME = "KitSeuwab";
export const SITE_DESCRIPTION =
  "A peer-to-peer resale marketplace for vintage football kits. Try every kit on with AI before you buy it.";
