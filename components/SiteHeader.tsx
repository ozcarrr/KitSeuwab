import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b-2 border-ink/80 bg-paper/90 backdrop-blur supports-[backdrop-filter]:bg-paper/75 sticky top-0 z-30">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-baseline gap-2" aria-label="KitSeuwab home">
          <span className="font-display text-2xl font-bold uppercase tracking-wide">KitSeuwab</span>
          <span className="hidden font-mono text-[11px] uppercase tracking-widest text-ink-faint sm:inline">
            vintage kit exchange
          </span>
        </Link>
        <nav aria-label="Main">
          <ul className="flex items-center gap-1 text-sm font-medium">
            <li>
              <Link href="/" className="inline-flex min-h-11 items-center rounded-full px-3 hover:bg-ink/5">
                Catalog
              </Link>
            </li>
            <li>
              <Link
                href="/sell"
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-ink px-4 font-semibold text-paper hover:bg-teal-deep"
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
