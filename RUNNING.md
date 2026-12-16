# RUNNING.md: KitSeuwab session log

Read this first each session. Resume in 2 minutes: **Status → Next step → Open questions**.

## Status (2026-12-16)
- **Phase:** P0, P2–P6 ✅ (committed). Deployed at https://kitseuwab.vercel.app (mock mode, iPhone Safari checked by the user).
  **P7 docs drafted** (uncommitted): README.md, docs/DEVPOST.md, docs/VIDEO.md, docs/screenshots/. 12 `TODO (after P1)` markers are left.
  **Images:** models A and B (fictional, AI-generated) and Shiokaze as flat-lay plus ghost (`shiokaze-1994-home-ghost.jpg`, P1 test only). All are uncommitted. P1 waits for the API key (requested 2026-12-15).
- **Mode:** `MOCK_MODE=true`. **0 credits spent.**
- `npm run build` ✅ · `npm run lint` ✅ · `npm run check:demo` ✅ (manifest `[]`) · no key in client bundles · P6 checked in Chromium at 390/768/1366 and in Firefox at 390 (see "Verification P6 (QA)").
- P5 and P6 were each built by an orchestrator plus 2 subagents (one builder, one QA).
  The contracts are `lib/locker/types.ts` and `lib/demo/types.ts`.
- ⚠️ During P5 the builder killed a parent process while stopping its server, and that reset the user's session.
  Agent prompts now require stopping only the exact PIDs the agent started (nohup PID + the listener from `ss -ltnp`).

## Next step
1. **User: deploy to Vercel**, following **docs/DEPLOY.md** (Stage A now, in mock mode; Stage B after P1):
   - Set `PUBLIC_BASE_URL` to the production domain **before the first production build** (OG, robots and sitemap URLs are fixed at build time).
   - Keep `MOCK_MODE=true` until the key arrives.
   - Then check `/api/credits`, run a mock try-on, and open `?demo=1`. Open it on an iPhone too (Safari is untested).
2. **When the key arrives → P1:** 1–2 confirmed live credits. Test a flat-lay vs a ghost-mannequin kit photo on demo model A, through the real UI.
   - Needs `public/models/model-a.jpg` and `public/garments/shiokaze-1994-home.jpg`.
   - `.env.local`: `MOCK_MODE=false`, `MAX_LIVE_TRYONS=1`, `CREDIT_FLOOR=85`.
   - Check that the live JPEG reaches the locker with `xmp-verified` and that "Download original" keeps the XMP.
3. **After P1 → demo results** (budget about 6 credits, each confirmed first):
   - Generate them through the real UI.
   - Use "Download original" from the locker (the bytes are unchanged) and save each as `public/demo/<listingId>__<modelId>.jpg`.
   - Add a row to `data/demo-results.json`.
   - Run `npm run check:demo`, which must report the XMP marker present.
4. **P7:** the README (setup, architecture, "API usage depth"), screenshots, the judge test path, the credit reserve check, and submission.
5. Open items (none blocking):
   - The demo banner appears after hydration, a small layout shift (CLS ≤ 0.08) for demo visitors only. A fix would be an inline head script that sets `data-demo` on `<html>`.
   - `/kits/unknown` returns HTTP 200 with the not-found UI (a soft 404 from Partial Prerender streaming, marked noindex). A fix would be a `proxy.ts` id check.
   - The over-4.4 MB result fallback is untested.
   - If another open tab blocks the IndexedDB upgrade, the message is misleading.
   - Add the fictional names used in the UI copy to the web check: 月見坂ローヴァーズ / Tsukimizaka Rovers.

## Credit ledger (100 total)
Budget: ≤15 dev tests · ~6 cached demo results · ~10 video takes · ≥50 judge reserve.

| # | Date (UTC) | Purpose | Try-on id | Result | Credits after |
|---|------------|---------|-----------|--------|---------------|
| – | – | (none yet) | – | – | 100 |

Totals: dev 0/15 · demo 0/6 · video 0/10 · reserve ≥50 ✅

The server also logs every live event as `[clothsy-ledger] {...}` (Vercel logs) and, in
`next dev`, appends to `.ledger.local.jsonl` (gitignored). Copy rows from there into this table.

## Decisions
- **Next.js 16.5.2** (create-next-app default) with Cache Components on. The GET routes call
  `connection()` or read params, so they're never prerendered. No `runtime`/`dynamic` exports (not allowed with Cache Components).
- **Budget guard without a database.** It has three layers:
  1. `MOCK_MODE` (default true).
  2. `MAX_LIVE_TRYONS` counts starts per warm instance, and 0 means live is off. On Vercel the
     count resets on cold starts, so it is only a fuse.
  3. **New env `CREDIT_FLOOR`:** a fresh `account.credits()` call before every live start, which
     refuses if the start would go below the floor. This is the real guarantee. Dev: 85. Production: 5.
- **Idempotency:** the browser sends one `clickId` per click, and the server uses `ks_<clickId>` as
  the Clothsy idempotency key. A retried request never charges twice.
- **Dedupe:** the key is sha256(person bytes) plus the garment reference (listing path or sha256 of
  its bytes). The in-memory map holds the try-on id for 23 h, so reusing it calls `retrieve()`
  again (free). On failure the entry is dropped so the shopper can retry. Locker-side (IndexedDB)
  dedupe comes in P3/P5.
- **AI label:** per the docs (/docs/api/ai-label) it is an **XMP block inside the image file**
  (IPTC DigitalSourceType `compositeWithTrainedAlgorithmicMedia`). There is no JSON field or header.
  So:
  - The server relays the result **bytes unchanged** and checks the marker (`X-AI-Label: xmp-verified | not-detected | mock`).
  - The client must store the Blob as received (no canvas re-encode).
  - The share card (canvas PNG) loses the XMP, so it must carry a visible AI badge. Keep the original file alongside it.
- **Poll response:** pending and failed return JSON. Success returns the image bytes with
  `X-Tryon-Status: success` and `X-AI-Generated: true`. If the image is over 4.4 MB (Vercel's 4.5 MB
  body cap), the route returns JSON `{status:"success", resultUrl}` instead.
- **Rate limits:** the docs allow 60 status checks per minute per account, so `retrieve()` results
  are memoized for 2 s per id. Starts are limited to 12 per minute (429 is mapped, with Retry-After).
- **Static images to Clothsy:** if `PUBLIC_BASE_URL` is an https URL (production), they go by URL.
  Otherwise (local dev) they are read from `/public` and uploaded, which is free. Use the
  **production** domain, not a preview URL: Vercel preview protection would make Clothsy's fetch fail.
- **SDK client in handlers:** `timeoutMs: 7000, maxRetries: 1`, to stay under the 10 s `maxDuration`.
  `waitFor`/`run` are never used.
- **Mock mode** uses the same code paths and throws real SDK error classes. Set the
  `mockScenario` form field to one of: success, slow, failed, stuck, person_rejected,
  garment_rejected, rate_limited, no_credits. The mock result is an SVG watermarked "MOCK".
- **Seed catalog:** 8 fictional clubs (ja, de, es, it, el, ko, pt-BR, ar). Arabic is RTL, so
  render names with `lang` + `dir="auto"`.

- **P2 catalog:**
  - Filters (era, size, price band, country, sort, text search) live in the URL, so filtered views
    can be shared. `Catalog` (client, `useSearchParams`) sits inside `<Suspense>`, and its fallback
    is the full server-rendered grid.
  - Search ignores case and diacritics: it matches the original-script name, the romanization,
    country, era, year and city. Every word must match.
- **Kit art placeholder:** each listing has an `art` field (`base`, `accent`, `pattern`, `sleeves`)
  used to draw an SVG jersey with an invented crest (`components/KitArt.tsx`). A real photo replaces
  it automatically once `public/garments/<id>.jpg` exists: `lib/assets.ts` checks this at build time,
  or on every request in dev.
- **Listing pages:** `/kits/[id]`, prerendered with `generateStaticParams` (all 8). Unknown ids go to
  `app/not-found.tsx`. `PageProps<"/kits/[id]">` with `await params` (Next 16).
- **Visual identity, "sticker album":**
  - Paper `#f3ead8`, ink `#1d2a33`, teal `#1f6f78`, stamp red `#c8453b`, mustard `#e0a526`.
  - Oswald for display text, Geist for body text. CJK, Greek and Arabic fall back to system Noto fonts.
  - `.sticker` (perforated card), `.chip` and `.stamp` are in `globals.css`.
  - Light theme only.

### P3 pipeline (agent)
- **Files:** `lib/tryon/api.ts` (fetch helpers, error classification), `useTryOn.ts`, `useBudget.ts`,
  `locker.ts`, `prepare-image.ts`. No new dependencies.
- **Polling:** first poll 2.5 s after the job starts, every 2.5 s, then ×1.25 per poll after 20 s (cap 5 s).
  Client timeout 90 s → `TIMEOUT`. A poll 429 waits Retry-After (or 5 s) and keeps going. Up to 3
  consecutive network/5xx poll failures are tolerated, the 4th → `NETWORK`.
- **Retry:** a transient error while polling (TIMEOUT/NETWORK/5xx) or `cancel()` after the job exists
  resumes polling the same job (fresh 90 s clock). Otherwise retry re-POSTs with the **same clickId**
  (same Clothsy idempotency key, never charged twice). After phase `failed` (refunded) retry uses a new clickId.
- **`failed` phase** carries `error.code = "TRYON_FAILED"` with the server's message (retryable).
  `elapsedMs` restarts on every run (start or retry), so it matches the timeout progress bar.
- **Image prep:** decode with `createImageBitmap(..., {imageOrientation:"from-image"})` (fallback `<img>`),
  reject shorter side < 400 px, redraw at ≤ 1600 px long side, JPEG 0.9 → 0.8 → 0.7 until ≤ 4 MB.
  The canvas redraw strips EXIF/GPS. Prepared once per click; retries resend the same bytes.
- **Locker:** metadata in localStorage `kitseuwab.locker.v1` (newest first by save time), blobs unchanged in
  IndexedDB `kitseuwab`/`results` keyed by jobId. Never stores the shopper's photo (`personRef` is
  `preset:<id>` or `upload`). Refuses empty blobs (remote-URL fallback results).

### P4 sell flow
- **Listings live in the seller's browser only:**
  - Metadata is in localStorage `kitseuwab.listings.v1`, the seller profile in `kitseuwab.seller.v1`, and photos in IndexedDB `kitseuwab`/`garments`.
  - The UI says so plainly. There are no accounts and no server storage, so the $0 and privacy story still holds.
- **IndexedDB v2:** `lib/idb.ts` is the one shared opener (stores `results` and `garments`). A v1 database is upgraded and its locker results are kept.
- **Ids:** listings are `u-<uuid>` and photos `<listing id>-p<n>`. Photo p0 is the front shot and is the only one sent to try-on.
  Sale listings are routed to `/kit?id=…` (client-rendered, noindex). Seed listings stay on the static `/kits/[id]` pages.
- **Seller photos:** they go through the same image-prep step as person photos (`prepareImage`): upright, EXIF/GPS stripped, ≤1600 px, JPEG ≤4 MB, short side ≥400 px.
- **Try-on with a user kit:** the request sends `garment` + `garmentTitle` instead of `listingId`. The server trims the title to 120 chars. Dedupe uses sha256 of the garment bytes.
- **Try-on title:** built from fields the seller picks (year, named colours, pattern, sleeves), e.g.
  "1996 retro-style football jersey, teal with a white diagonal sash, short sleeves", instead of free text.
- **Form rules:**
  - Year 1980–2009, which maps to an era. Whole-dollar prices from $5 to $2000.
  - A romanization is required. It is copied automatically from a Latin-script name, and it must contain at least one Latin letter.
  - An "Other" language code is canonicalised.
  - The ownership checkbox is required (own the kit, took the photos, no people in them).
- **Sold listings** leave the catalog but stay under "Your listings" with Relist. The catalog, the hero stats and other tabs update live, via the `storage` event and a same-tab event.

### P5 locker
- **`/locker`:** a static shell with client content (`useLocker()` via `useSyncExternalStore`). It updates when another tab changes the locker (`storage` event) and when this tab saves, removes or clears (`LOCKER_CHANGE_EVENT`).
- **LockerEntry** has optional `clubNameLatin`, `year` and `kitTitle`. Entries saved before P5 lack them, so their name, year and price come from the listing (`lib/locker/resolve.ts`).
  A sold user listing keeps its link. A listing that is gone shows "No longer listed".
- **Download original** gives the exact stored bytes, so Clothsy's XMP AI label stays intact.
- **Share card:**
  - A 1080×1350 PNG drawn on a canvas.
  - The result image is scaled to fit, never cropped.
  - A burned-in "AI-GENERATED TRY-ON" badge.
  - The original-script name, wrapped to 2 lines when long, with RTL for ar/he.
  - The romanization and year once, plus "Preview made with AI. Not a photo of the real kit being worn."
  - Because the card is a re-encode, we write our **own XMP** into an iTXt chunk (`XML:com.adobe.xmp`, right after IHDR, pure TypeScript CRC-32). It declares IPTC DigitalSourceType `compositeWithTrainedAlgorithmicMedia`. This is standard metadata, not a Clothsy API field.
  - Shared with `navigator.share({files})` when the browser supports it, otherwise downloaded.
- **Compare:** 2–3 try-ons via `?compare=id,id[,id]`. The selection survives a reload and works with Back and Forward. The locker never stores the shopper's photo, so there is no "before" image here.
- **Damaged or missing images:** a missing blob or an undecodable blob shows a placeholder, and the entry can be removed.

### P6 polish, demo mode, deploy readiness
- **Demo mode `?demo=1`:**
  - On/off: `?demo=1` or `?demo=0` in the URL wins, otherwise sessionStorage. The setting lasts for the tab; a new tab starts with it off.
  - Results are real Clothsy files in `/public/demo`, listed in `data/demo-results.json` (`DemoResult`). The browser loads the static file, with no API call and no credits.
    It shows an honest 450 ms "Loading the pre-generated try-on" state with no fake progress.
  - Only seed kits and demo models get ready results. Your own photo still runs a normal try-on, and consent is still required.
  - `mode: "demo"` on results and locker entries, with `jobId = demo-<tryOnId>`, so saving twice keeps one entry. `aiLabel` comes from checking the bytes for the IPTC marker.
  - A slim banner shows while it's on. While the manifest is empty, the banner says no pre-generated try-ons exist yet.
  - `npm run check:demo` (`scripts/check-demo.mjs`, read-only) checks the ids, the paths (a plain file name under `/demo/` with a jpg/png/webp extension), file sizes, content type against the file's first bytes, and the marker (a missing marker is only a warning).
- **States:**
  - `app/error.tsx` uses Next 16's `retry` prop and shows a "Ref" digest; `app/global-error.tsx` sits alongside it.
  - The redesigned "not in the album" 404.
  - No `loading.tsx`: every page is static or a prerendered shell with Suspense skeletons.
- **Copy:**
  - A "How it works" strip and a hackathon note: no real payments.
  - "Contact seller (demo)" on seed kit pages, as a disclosure that says nothing is sent.
  - The footer adds notes about fictional clubs, AI-generated try-ons and fictional AI models, plus a "Turn on demo mode" link (a full page load).
- **Accessibility tokens:**
  - `ink-faint` is now `#58656e` (5.0:1 on paper; was 2.97:1) and `stamp` is now `#b23a30` (4.96:1; was 4.02:1).
  - The focus ring is in `@layer base` and skips `[tabindex="-1"]`.
  - Reduced motion turns off the card tilt and makes animations run only once.
  - Every tap target is at least 44 px.
- **Metadata:**
  - `app/icon.svg` (an invented jersey mark; favicon.ico removed), `app/apple-icon.tsx` and `app/opengraph-image.tsx` (fictional shirts only).
  - `robots.ts` (blocks only `/api/`) and `sitemap.ts`. `lib/site.ts` picks the site URL: `PUBLIC_BASE_URL`, then `VERCEL_PROJECT_PRODUCTION_URL`, then localhost.
- **Security headers** (`next.config.ts`):
  - nosniff, Referrer-Policy, Permissions-Policy (camera, microphone, geolocation and topics off), X-Frame-Options DENY.
  - A minimal CSP: frame-ancestors, base-uri, object-src and form-action.
  - No script CSP: prerendered pages can't carry nonces, so it would need `'unsafe-inline'`.
- **README:** new "Demo mode" and "Deploy to Vercel (checklist)" sections. Vercel Hobby functions can run longer than 10 s; our routes cap themselves at `maxDuration = 10`.

### Deploy (2026-12-16)
- `docs/DEPLOY.md` is the step-by-step guide: Stage A deploys in mock mode, Stage B goes live. The README links to it.
- In `lib/clothsy.ts`, `publicBaseUrl` falls back to `https://$VERCEL_PROJECT_PRODUCTION_URL` on Vercel. Vercel doesn't bundle `/public` into functions, so the "read from /public and upload" path only works locally.
- **Vercel Hobby keeps runtime logs for 1 hour.** Copy the `[clothsy-ledger]` lines into the ledger right after each live session.

### P7 docs (2026-12-16)
- Built by an orchestrator plus a builder and a QA agent. The plan is in `/tmp/claude-1000/s/489543312215/scratchpad/p7/PLAN.md`.
- The README is ordered by the judging criteria: the live link, a judge path (checked on production in mock mode), and a 17-row "Clothsy API usage depth" table pointing each feature to a file and function (QA read every function).
  Then the architecture (Mermaid, rendered by QA), privacy and AI labelling, the credit budget, local setup and the limitations.
- QA corrected the judge steps to match the real UI text and softened claims nobody had verified (the try-on duration, HEIC handling).
- Every claim still to prove is marked `TODO (after P1)`: README 7, DEVPOST 3, VIDEO 2.
- **A real-brand kit photo was flagged and removed** (a national-team shirt with a manufacturer logo and federation crest). Seed images must be fictional: an invented crest, no text, no brands.
  Real kits the user owns are fine only for their own local `/sell` testing, never in commits, the demo or the video.

## Open questions (for you)
1. **Git:** repo on `main`, remote `origin` = https://github.com/ozcarrr/KitSeuwab.git. Per your global
   rules I never commit. Suggested P2 commit: `feat: catalog with url filters, listing pages and sticker-album design`.
2. **Date:** the brief says today is Dec 16, but the machine clock says 2026-12-15. I used the clock.
3. **Fictional names:** please do a quick web search on each club name before the video, so none
   matches a real club by accident.

## Human tasks
- [ ] **Now:** register on Devpost and request the API key: https://forms.gle/2vWGy3oZnfDJRQwv8 (takes 24–96 h).
- [ ] Generate images with a free tool (specs below) and drop them into `/public`.
- [ ] Later (P7): record the video, write the Devpost description, submit by Dec 30.

### Image specs
**Stand-in models**, files `/public/models/model-a.jpg`, `model-b.jpg`, `model-c.jpg`:
- A fictional adult (clearly 25+). Exactly one person, full body from head to shoes, standing and facing the camera. Face clearly visible, arms slightly away from the body.
- Plain light-grey or off-white background, even soft light.
- Wearing a plain fitted crew-neck T-shirt (solid neutral colour) and dark trousers. No logos, text or accessories over the torso.
- Portrait 3:4, about 1200×1600 px, JPEG quality ~85, **under 1 MB** (the hard limit is 4 MB).
- Vary the three models (body type, skin tone, gender presentation).

**Kit product shots**, files `/public/garments/<listing id>.jpg` (ids in `data/listings.json`):
- A single short- or long-sleeve football jersey matching that listing's `title` field (colours and pattern).
- **Front view**. Make two variants of the *first* kit only: (a) a flat-lay, (b) a ghost-mannequin (invisible 3D form). P1 tests which one Clothsy accepts, then you generate the rest in that style.
- Plain white or light-grey background. The whole shirt is in frame and centred, with a little margin.
- **No real logos, badges, sponsor names or brand marks.** A simple invented crest shape (a shield with a geometric motif, no text) is fine. Vintage fabric texture and collar details are welcome.
- Square 1:1 or 3:4, about 1200 px on the long side, JPEG, under 1 MB.

## Verification (2026-12-15, mock mode, `next start`)
- The credits route returns mock status and makes no API call.
- Missing consent returns 403. A malformed clickId returns 400. A non-image returns 415. An unknown listing returns 404.
- Mock scenarios: person_rejected returns 422 with a photo hint. rate_limited returns 429 with `Retry-After: 5`. no_credits returns 402.
- success: pending, then after 5 s an SVG with `x-ai-generated: true`. failed returns `{status:"failed"}`.
- Live mode with `MAX_LIVE_TRYONS=0` returns 503 LIVE_DISABLED before any network call, and the refusal is in the ledger.

## Verification P2 (2026-12-15, `next start` + headless Chromium)
- Home at 1366 px and 390 px: hero, filters (a sidebar on desktop, a collapsible panel on mobile), 8 cards. All scripts render, and the Arabic name is laid out right-to-left.
- `?era=2000s&size=XS` shows the "Empty slot in the album" state with Clear filters. `?q=mare` finds "Maré" (diacritics are ignored).
- Search in original scripts: 潮風, ακτη (no accent) and النخلة each return 1 kit.
- `/kits/nakhla-zarqa-1991-home`: name, romanization, price, size, era, condition meter, try-on teaser, story, seller card, related kits. `/kits/nope` returns 404 with the custom page.

## Verification P3 (QA)
Mock mode only, `next build` + `next start -p 3203`, headless Chromium over CDP at 390×844, 1366×768 and 1366×900.
Scripts: `/tmp/claude-1000/s/489543312215/scratchpad/qa/`, screenshots: `/tmp/claude-1000/s/489543312215/scratchpad/qa-*.png`.

**Scenarios (all pass):**
- **success:** onboarding on first open. Create stays disabled until a model is chosen and consent is ticked. A rapid double click sends exactly 1 POST. 2 polls, then the result. Focus moves to the heading on progress and on success. The Download link is a `blob:` URL (`kitseuwab-<id>-tryon.svg`). The slider moves 10 steps with the arrow keys and updates `aria-valuetext`. No visible control in the success view is under 44 px.
- **slow:** "Taking a little longer…" from 20 s, success at about 27 s.
- **stuck:** the 20 s and 45 s copy appear. TIMEOUT arrives at 90 s. Poll gaps are 2.5 s ×8, then 3.1, 3.9, 4.9, then 5 s. No GET after the timeout. "Keep waiting" resumes polling the same job with no new POST. Cancel stops polling (0 GETs in the next 6 s).
- **failed → Try again:** the second POST has a **new** clickId.
- **rate_limited:** the "Try again in Ns" countdown keeps the button disabled, and it re-enables at 0. The retry POST reuses the **same** clickId.
- **person_rejected:** the photo branch shows tips and "Choose another photo". Choosing another photo resets consent.
- **garment_rejected, no_credits:** each shows its own branch. The raw code only appears as a small "Ref:" line.
- **Upload:** a `.heic` file gets a friendly "isn't a JPEG or PNG" message. A JPEG with EXIF Orientation=6 and GPS data (stored 1200×900) is sent as a 900×1200 JPEG with no Exif or GPS block, and the before image is upright. Uploading resets consent. A 300×300 photo gets the "too small" photo branch.
- **Locker:** Save stores the unchanged blob in IndexedDB (`image/svg+xml`, 1015 B) and the metadata with `personRef:"upload"`. Close returns focus to the trigger. Reopening shows "Saved to your locker ✓", and the image and Download still work.
- **Cancel and Esc:** Cancel during progress goes back to setup, with 0 GETs in the next 8 s, and starting again works. Esc during progress closes the dialog, stops polling (0 GETs in 8 s) and returns focus. A backdrop click during progress doesn't close the dialog.
- No console errors or failed requests in any run.

**Fixes made:**
1. **Success layout (desktop):** from `sm` the before/after sits left of a 13 rem action column. Its width is capped by the dialog height, so on 1366×768 the image, the AI badge and all actions are visible without scrolling. On mobile the badge stays on the image and only the actions scroll.
2. **Mock control (mobile):** the DEV scenario select is now one compact inline control on the cost line, and the mock cost text is shorter. The setup footer went from about 220 px to 121 px at 390 px (live mode is about 108 px).
3. **Focus:** progress and success move focus to their heading. Before, focus was lost when the Create or Cancel button unmounted.
4. **Keep waiting:** the progress UI now continues from the time already waited, so it no longer jumps back to "usually 20 to 40 seconds". There is new copy from 90 s.
5. **rate_limited copy:** the server text "try again in a minute" contradicted the 5 s countdown. The client now shows its own text.
6. **garment_rejected:** this now has its own branch ("Try another kit", "Back to the kit"). Before, it offered a "Start over" that would fail again.
7. **Budget error copy:** removed the extra "come back a bit later" line, which contradicted the server's "come back tomorrow".

**Open (not changed):**
- `lib/clothsy.ts` `toApiError` sends the generic "Please try again in a minute" text even when `retryAfter` is a few seconds. The client now covers this. A server-side fix would build the message from `retryAfter`.
- The success → reopen flow keeps the result in memory only. Once the page is reloaded, the result is reachable only through the locker (P5).
- Not tested in a browser: real touch drag on the slider inside a scrolling sheet, and the remote-URL (>4.4 MB) result fallback, which can't be produced in mock mode.

## Verification P4 (QA)
Mock mode, `next start -p 3302`, headless Chromium over CDP at 390×844 and 1366×900. 0 credits spent.
Scripts and screenshots: `/tmp/claude-1000/s/489543312215/scratchpad/p4qa/`.

**Checks (all pass):**
- **IndexedDB:** a v1 database with a locker result upgrades to v2 and keeps it. With an old v1 tab open, publishing fails softly with nothing written, and works after that tab closes.
- **Double submit:** 3 submits in the same tick create exactly 1 listing.
- **Validation:** every message was checked: year limits, price limits, story limit and counter, nickname and city, "Other" language code, attestation.
  The error summary takes focus and each of its links focuses the right field. Every control has a label.
- **RTL and CJK:** Arabic and Japanese names keep the right `lang` and direction in the form, on cards and in headings. The automatic romanization copy works.
- **Photos:**
  - A photo with EXIF Orientation=6 and GPS is stored upright with no EXIF or GPS data.
  - A transparent PNG gets a white background.
  - HEIC, .txt and too-small files each get their own friendly message.
  - At most 4 photos. Move, Make front and Remove all work, and focus is kept.
- **Try-on on a user kit:** success, garment_rejected, failed and rate_limited all work. The request carries the front photo and `garmentTitle`, with no `listingId`.
  Seed kits still send `listingId`. The locker saves results with the `u-` id.
- **Kit page:** the new-listing banner (shown once, then `?new=1` is removed), gallery, sold and relist, not found, and "Try-on is off" when the photos are missing.
- **Catalog:** user listings work with search, filters, sort and the country list, and carry the "Your listing" badge. Sold listings are left out. CLS is 0.
- **Other tabs:** creating, marking sold and removing a listing in one tab shows up in another tab without a reload.

**QA fixes:** 8 in total.
1. A reload no longer shows the new-listing banner again.
2. The hero stats now include this browser's listings.
3. A double submit can no longer get past the guard (it is now a ref).
4. "12.50" no longer becomes $1250.
5. Focus no longer gets lost after Make front or Remove.
6. The error-summary link for photos now works when 4 photos are chosen.
7. A photo that finishes preparing after you leave the page no longer leaks its preview URL.
8. The drawn-kit fallback is the right size in thumbnails.

**Not tested:** `next dev` (StrictMode), a real storage-quota error, touch drag, and an uploaded person photo together with a user kit (code review only).

## Verification P5 (QA)
Mock mode, `next start -p 3401/3402`, headless Chromium at 390×844 and 1366×900. 0 credits spent.
Scripts and screenshots: `/tmp/claude-1000/s/489543312215/scratchpad/p5/` (builder) and `/tmp/claude-1000/s/489543312215/scratchpad/p5qa/` (QA).

- **Results:** builder's e2e 42/42 and extras 11/11, QA's script 36/36, at both sizes. The orchestrator re-ran QA's script at 390 after its last fix: 36/36.
- **Mock try-on and saving:** a mock try-on saves to the locker, and the "Open your locker" link and the header count update.
  - Seed, active, sold and gone listings all display correctly.
  - So do old entries without the new fields, and entries whose image is missing or damaged.
- **Compare:** mouse and keyboard work, the limit is 3 with a message, and 21 rapid toggles stay consistent.
  - Bad, duplicate, empty and garbage ids are handled, and Back and Forward work.
  - No page overflow at 390 px.
- **Share cards:**
  - Tested in ja, ko, el and ar, plus long Latin, Japanese and Arabic names (2-line wrap) and the MOCK SVG.
  - Very tall and very wide images, and a 4000×6000 JPEG, are scaled to fit, never cropped. A damaged image gives a friendly error.
  - Oswald has loaded by the time of the first draw after a cold load.
- **PNG metadata:** every CRC is valid and the iTXt chunk is #1. The XMP parses as XML, and its DigitalSourceType is the exact IPTC URI.
- **Accessibility:** focus moves into and out of the dialog correctly and Esc closes it. Every target is at least 44 px, the alt text starts with "AI-generated try-on preview", and the header has no layout shift.
- **Other tabs:** removing or clearing in another tab updates this one, including an open dialog.
- **Clean run:** no object URL leaks and no console or hydration errors.

**QA fixes:**
1. The year appeared twice on the share card; it now appears once.
2. Long names were squeezed into condensed text; they now wrap to 2 lines.
3. After removing the last item, focus went to the page body; it now goes to the empty-state heading.
4. The pick limit of 3 now shows a message.

**Orchestrator fix:** a damaged stored image showed a broken `<img>`; it now shows "Image can't be shown".

**Not tested:** the real share sheet on a phone, Safari and Firefox, live Clothsy JPEGs with XMP, a storage quota error, and `next dev`.

## Verification P6 (QA)
Mock mode, `next start -p 3501/3502`. Chromium at 390/768/1366, Firefox 161 headless (WebDriver BiDi) at 390. 0 credits spent.
Scripts and screenshots: `/tmp/claude-1000/s/489543312215/scratchpad/p6/` (builder) and `/tmp/claude-1000/s/489543312215/scratchpad/p6qa/` (QA).

- **Demo mode:** 35/35 checks at each size, using a temporary 3-entry manifest (removed afterwards).
  - On/off, Instant labels, cost line, a double click fetching once, and no `/api/tryon` request.
  - aiLabel is `xmp-verified` or `not-detected` as appropriate, the stored blob is byte-identical, and saving twice keeps one entry.
  - A missing file shows the retryable error. Cancel and Esc work, and so do live-blocked, own-upload and user-listing cases.
  - No hydration warnings.
- **check:demo:** catches every broken manifest tried.
- **Error pages:** `error.tsx` and `global-error.tsx` were triggered at runtime and Retry recovers (temporary triggers removed). Every 404 route shows the not-found UI with noindex.
- **All pages:** no overflow, targets ≥ 44 px, and no contrast failures.
  - Keyboard focus rings show on every control type, and none on script-focused headings.
  - Reduced motion is respected. Contact seller works as a disclosure.
- **Security headers:** present everywhere, and they don't break fonts, blob images, uploads, the share card or the dialogs.
- **Earlier phases:** the sell flow, mock try-ons (success, person_rejected, failed), locker compare and the share card still work.
- **Firefox:** the demo banner, try-on dialog, demo success, locker and share card all work.

**QA fixes:**
1. The footer's "Turn on demo mode" did nothing when clicked on `/`; it is now a full page load.
2. The mock scenario select is now 44 px tall (was 32).
3. The README wrongly said Hobby functions are capped at 10 s.

**Orchestrator fix:** `check:demo` would crash on a `/demo/..` path; the path check now requires a plain image file name.

**Not tested:** Safari, real Clothsy demo files, the real `navigator.share` path, and phone camera capture.
