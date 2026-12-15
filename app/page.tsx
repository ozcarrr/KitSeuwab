import { listings } from "@/lib/listings";

// P0 placeholder. The catalog grid lands in P2.
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">KitSeuwab</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        Vintage football kits, resold person to person. Try every one on before you buy.
      </p>
      <ul className="mt-10 grid gap-3 sm:grid-cols-2">
        {listings.map((l) => (
          <li key={l.id} className="rounded-lg border border-black/10 p-4 dark:border-white/15">
            <p lang={l.languageTag} dir="auto" className="text-lg font-medium">
              {l.clubNameOriginal}
            </p>
            <p className="text-sm text-zinc-500">
              {l.year} · {l.country} · size {l.size} · ${l.price}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-10 text-xs text-zinc-500">All clubs shown are fictional.</p>
    </main>
  );
}
