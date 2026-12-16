"use client"; // Error boundaries must be Client Components

import Link from "next/link";
import { useEffect } from "react";
import { btnPrimary, btnSecondary } from "@/components/tryon/shared";

/** Unexpected error inside a page: the header and footer stay, this replaces the page body. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;

  return (
    <div role="alert" className="mx-auto flex w-full max-w-xl flex-col items-center px-6 py-20 text-center sm:py-24">
      <p className="stamp">Torn page</p>
      <h1 className="mt-5 font-display text-4xl font-bold uppercase leading-[1.05]">Something went wrong</h1>
      <p className="mt-3 text-ink-soft">
        This page didn&apos;t load properly. Trying again usually fixes it. Your locker and listings are safe on this
        device.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        <button type="button" className={btnPrimary} onClick={() => retry()}>
          Try again
        </button>
        <Link href="/" className={btnSecondary}>
          Back to the catalog
        </Link>
      </div>
      {digest && <p className="mt-6 font-mono text-[11px] text-ink-faint">Ref: {digest}</p>}
    </div>
  );
}
