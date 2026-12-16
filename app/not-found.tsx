import type { Metadata } from "next";
import Link from "next/link";
import { btnDark, btnSecondary } from "@/components/tryon/shared";

export const metadata: Metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center px-6 py-20 text-center sm:py-24">
      <p className="stamp">Missing sticker</p>
      <h1 className="mt-5 font-display text-4xl font-bold uppercase leading-[1.05]">This page isn&apos;t in the album</h1>
      <p className="mt-3 text-ink-soft">The kit may have sold, or the link is wrong.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        <Link href="/" className={btnDark}>
          Browse the catalog
        </Link>
        <Link href="/sell" className={btnSecondary}>
          Sell a kit
        </Link>
      </div>
    </div>
  );
}
