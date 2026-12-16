export function SiteFooter() {
  return (
    <footer className="mt-16 border-t-2 border-ink/80">
      <div className="mx-auto grid w-full max-w-6xl gap-2 px-4 py-8 text-sm text-ink-soft sm:px-6">
        <p>
          <strong className="font-semibold text-ink">All clubs in this catalog are fictional.</strong> Their names,
          crests and kits are original designs made for this demo. They are not real teams or brands.
        </p>
        <p>
          Try-on images are AI-generated previews. Fit, colour and drape may differ from the real kit.
        </p>
        <p className="font-mono text-xs text-ink-faint">Made for HackTheFashion Global&apos;26 · MIT licensed</p>
      </div>
    </footer>
  );
}
