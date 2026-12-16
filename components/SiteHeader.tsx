import Link from "next/link";
import { LockerNavLink } from "./LockerNavLink";

export function SiteHeader() {
  return (
    <header className="border-b-2 border-ink/80 bg-paper/90 backdrop-blur supports-[backdrop-filter]:bg-paper/75 sticky top-0 z-30">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link href="/" className="flex min-h-11 items-center rounded-md" aria-label="KitSeuwab home">
          <span className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold uppercase tracking-wide">KitSeuwab</span>
            <span className="hidden font-mono text-[11px] uppercase tracking-widest text-ink-faint md:inline">
              vintage kit exchange
            </span>
          </span>
        </Link>
        <nav aria-label="Main">
          <ul className="flex items-center gap-0.5 text-sm font-medium sm:gap-1">
            <li>
              <Link href="/" className="inline-flex min-h-11 items-center rounded-full px-2.5 hover:bg-ink/5 sm:px-3">
                Catalog
              </Link>
            </li>
            <li>
              <LockerNavLink />
            </li>
            <li>
              <Link
                href="/sell"
                className="ml-1 inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-ink px-3.5 font-semibold sm:px-4 text-paper hover:bg-teal-deep"
              >
                Sell a kit
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
