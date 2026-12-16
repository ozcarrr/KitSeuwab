import type { MetadataRoute } from "next";
import { listings } from "@/lib/listings";
import { siteUrl } from "@/lib/site";

/** Public pages only: /locker and /kit?id= live in each visitor's own browser. No dates, so it prerenders. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const url = (path: string) => new URL(path, base).toString();
  return [
    { url: url("/"), changeFrequency: "weekly", priority: 1 },
    { url: url("/sell"), changeFrequency: "monthly", priority: 0.5 },
    ...listings.map((l) => ({ url: url(`/kits/${l.id}`), changeFrequency: "monthly" as const, priority: 0.8 })),
  ];
}
