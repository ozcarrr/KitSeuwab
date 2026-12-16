import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center px-6 py-24 text-center">
      <p className="stamp">Missing sticker</p>
      <h1 className="mt-5 font-display text-4xl font-bold uppercase">This kit isn&apos;t in the album</h1>
      <p className="mt-3 text-ink-soft">It may have sold, or the link is wrong.</p>
      <Link href="/" className="mt-8 rounded-full bg-ink px-6 py-3 font-semibold text-paper hover:bg-ink-soft">
        Browse the catalog
      </Link>
    </div>
  );
}
