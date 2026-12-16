export function SiteFooter() {
  return (
    <footer className="mt-16 border-t-2 border-ink/80">
      <div className="mx-auto grid w-full max-w-6xl gap-2 px-4 py-8 text-sm text-ink-soft sm:px-6">
        <p>
          <strong className="font-semibold text-ink">All clubs in this catalog are fictional.</strong> Their names,
          crests and kits are original designs made for this demo. They are not real teams or brands.
        </p>
        <p>
          Try-on images are AI-generated previews. Fit, colour and drape may differ from the real kit. Demo models
          are fictional, AI-generated adults.
        </p>
        <p>
          This is a hackathon demo: there are no real payments or accounts, and nothing is shipped.
        </p>
        <p>
          {/* A full load on purpose: a client-side Link to "/?demo=1" from "/" keeps the pathname, so the
              banner's per-route sync never sees the new param and demo mode wouldn't turn on. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- see above */}
          <a href="/?demo=1" className="inline-flex min-h-11 items-center font-medium text-teal underline underline-offset-4 hover:text-teal-deep">
            Turn on demo mode (instant pre-generated try-ons)
          </a>
        </p>
        <p className="font-mono text-xs text-ink-soft">Made for HackTheFashion Global&apos;26 · MIT licensed</p>
      </div>
    </footer>
  );
}
