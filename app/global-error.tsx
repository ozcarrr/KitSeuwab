"use client"; // Error boundaries must be Client Components

import "./globals.css";

/**
 * Last-resort error page, used only when the root layout itself fails. It replaces the
 * whole document, so it brings its own <html>, <body> and styles (no web fonts: system fallbacks).
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh items-center justify-center p-6">
        <title>Something went wrong · KitSeuwab</title>
        <main role="alert" className="flex max-w-md flex-col items-center text-center">
          <p className="font-display text-3xl font-bold uppercase tracking-wide">KitSeuwab</p>
          <h1 className="mt-6 font-display text-2xl font-bold uppercase">Something went wrong</h1>
          <p className="mt-3 text-ink-soft">
            The site didn&apos;t load properly. Please try again. Your locker and listings are safe on this device.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            className="mt-8 inline-flex min-h-11 items-center justify-center rounded-full bg-mustard px-5 font-semibold text-ink hover:bg-[#cf961c]"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
