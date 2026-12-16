"use client";

import { useUserListings } from "@/lib/sell/store";

/**
 * Hero numbers. The server renders the seed catalog; after hydration this browser's
 * live listings are added, matching the grid below (sold ones are left out there too).
 * The digits are monospace, so a changing count doesn't shift the layout.
 */
export function HeroStats({ seedCount, seedCountries }: { seedCount: number; seedCountries: string[] }) {
  const mine = (useUserListings() ?? []).filter((l) => l.status === "active");
  const kits = seedCount + mine.length;
  const countries = new Set([...seedCountries, ...mine.map((l) => l.country)]).size;

  return (
    <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2 font-mono text-sm">
      <div className="flex gap-2">
        <dt className="text-ink-faint">Kits</dt>
        <dd className="font-semibold">{kits}</dd>
      </div>
      <div className="flex gap-2">
        <dt className="text-ink-faint">Countries</dt>
        <dd className="font-semibold">{countries}</dd>
      </div>
      <div className="flex gap-2">
        <dt className="text-ink-faint">Try-on</dt>
        <dd className="font-semibold">on every kit</dd>
      </div>
    </dl>
  );
}
