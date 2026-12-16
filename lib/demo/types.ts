/**
 * P6 CONTRACT for demo mode (`?demo=1`). Browser-safe. Change only through the orchestrator.
 *
 * Purpose (brief): judges explore instantly without spending credits. A few
 * REAL Clothsy results, generated once during P1/P6 with confirmed credits, are
 * shipped as static files in /public/demo, byte-for-byte as Clothsy returned
 * them (never re-encoded: the XMP AI label lives inside). Live try-on stays
 * available within budget.
 *
 * Until those files exist the manifest is empty and demo mode must still work
 * gracefully (banner explains, everything else behaves as normal).
 */

/** data/demo-results.json is DemoResult[]; hand-edited when real results are added. */
export interface DemoResult {
  /** Seed listing id (data/listings.json). Demo results exist only for seed kits. */
  listingId: string;
  /** Demo model id (lib/demo-models.ts). */
  modelId: string;
  /** Path under /public, e.g. "/demo/shiokaze-1994-home__model-a.jpg". */
  image: string;
  /** "image/jpeg" | "image/png" | "image/webp", as Clothsy returned it. */
  contentType: string;
  /** Clothsy try-on id it came from (provenance; shown small in the UI and the README). */
  tryOnId: string;
  /** ISO date it was generated. */
  generatedAt: string;
}

/** Turning demo mode on: `?demo=1` on any page sets it; `?demo=0` clears it. Persisted per tab. */
export const DEMO_PARAM = "demo";
export const DEMO_SESSION_KEY = "kitseuwab.demo.v1"; // sessionStorage "1"

/**
 * TryOnResult.mode and LockerEntry.mode gain "demo" (in addition to "mock" | "live").
 * aiLabel for demo results: "xmp-verified" when scripts/check-demo.mjs confirmed the marker at
 * build time (field not stored; the UI may simply say "Pre-generated with Clothsy AI").
 *
 * Exports:
 *
 * lib/demo/demo.ts (browser-safe):
 *   demoResults: DemoResult[]                                  // the manifest, typed
 *   findDemoResult(listingId: string, modelId: string): DemoResult | undefined
 *   hasDemoResultsFor(listingId: string): boolean
 *   useDemoMode(): { on: boolean | null; set(on: boolean): void } // null until hydrated; reads ?demo= then sessionStorage
 *
 * Try-on integration (useTryOn / TryOnPanel):
 *   When demo mode is on, the person is a demo model (preset), and findDemoResult(listing, model)
 *   exists, start() fetches the static file instead of POSTing /api/tryon: phases go
 *   preparing → success quickly (a short, honest "Loading the pre-generated try-on" state, no fake
 *   progress bar pretending to be AI work), result.mode = "demo", deduped = false, blob = the file
 *   bytes unchanged. Consent is still required (same flow, same checkbox). No credits, no API call.
 *   Otherwise everything works exactly as today (mock or live).
 *   The setup view, in demo mode, marks which demo models have a ready result for this kit
 *   ("Instant · pre-generated") and the cost line says "Pre-generated · no credits used".
 *
 * scripts/check-demo.mjs (node, no deps; npm script "check:demo"):
 *   validates the manifest (listing and model ids exist, files exist under /public, size ≤ 4.4 MB,
 *   content type matches magic bytes) and reports for each file whether the IPTC
 *   "compositeWithTrainedAlgorithmicMedia" XMP marker is present. Exit 1 on any invalid entry;
 *   missing marker is a warning. Read-only: never calls Clothsy.
 */
