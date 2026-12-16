import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LockerApp, LockerSkeleton } from "@/components/locker/LockerApp";

export const metadata: Metadata = {
  title: "Your locker",
  description: "Your saved AI try-ons, kept on this device: compare them side by side and share a card.",
  // The locker lives in the visitor's own browser: nothing here for search engines.
  robots: { index: false },
};

/** Static shell; the saved try-ons are read from this browser on the client. */
export default function LockerPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
      <nav aria-label="Breadcrumb" className="py-5 text-sm">
        <Link href="/" className="text-ink-soft underline-offset-4 hover:underline">
          ← Back to the catalog
        </Link>
      </nav>

      <header className="mb-8 max-w-2xl">
        <p className="stamp">Your locker</p>
        <h1 className="mt-4 font-display text-4xl font-bold uppercase leading-[1.05] tracking-tight sm:text-5xl">
          Saved <span className="text-teal">try-ons</span>
        </h1>
        <p className="mt-4 text-lg text-ink-soft">Look back, compare kits side by side, and share a card.</p>
        <p className="mt-3 flex gap-2 text-sm text-ink-soft">
          <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden="true" focusable="false">
            <path
              fill="currentColor"
              d="M8 1a3.5 3.5 0 0 0-3.5 3.5V6H4a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-.5V4.5A3.5 3.5 0 0 0 8 1zm-2 5V4.5a2 2 0 1 1 4 0V6H6z"
            />
          </svg>
          <span>
            Saved only on this device. Your own photo is never saved: only the AI-generated result.
          </span>
        </p>
      </header>

      <Suspense fallback={<LockerSkeleton />}>
        <LockerApp />
      </Suspense>
    </div>
  );
}
