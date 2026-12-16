import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b-2 border-ink/80 bg-paper/90 backdrop-blur supports-[backdrop-filter]:bg-paper/75 sticky top-0 z-30">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-baseline gap-2" aria-label="KitSeuwab home">
          <span className="font-display text-2xl font-bold uppercase tracking-wide">KitSeuwab</span>
          <span className="hidden font-mono text-[11px] uppercase tracking-widest text-ink-faint sm:inline">
            vintage kit exchange
          </span>
        </Link>
        <nav aria-label="Main">
          <ul className="flex items-center gap-1 text-sm font-medium">
            <li>
              <Link href="/" className="rounded-full px-3 py-2 hover:bg-ink/5">
                Catalog
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
