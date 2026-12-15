# RUNNING.md: KitSeuwab session log

Read this first each session. Resume in 2 minutes: **Status → Next step → Open questions**.

## Status (2026-12-15)
- **Phase:** P0 done (scaffold, env, `lib/clothsy.ts`, 3 routes). Git initialised, nothing committed or pushed yet (see Open questions).
- **Mode:** `MOCK_MODE=true`. No API key yet. **0 credits spent.**
- `npm run build` ✅ · `npm run lint` ✅ · mock smoke test of all routes ✅ (see "Verification").

## Next step
P1 (needs the API key and your OK on credits): first real try-on, 1–2 credits, to check that Clothsy
accepts our garment image format **before** you generate the full seed set.
1. Put 1 model image + 1 garment image in `/public/models/model-a.jpg` and `/public/garments/shiokaze-1994-home.jpg`.
2. `.env.local`: key, `MOCK_MODE=false`, `MAX_LIVE_TRYONS=1`, `CREDIT_FLOOR=85`.
3. Run one try-on with curl (see README "Local dev"), then log it in the ledger below.
4. If you get `GARMENT_REJECTED` for a flat-lay, try a ghost-mannequin or on-model shot.

While waiting for the key: P2 (catalog grid + listing page) can go ahead in mock mode.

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

## Open questions (for you)
1. **Git:** repo initialised on `main` with remote `origin` = https://github.com/ozcarrr/KitSeuwab.git (still empty). Per your global
   rules I never commit. Suggested first commit: `feat: scaffold app, clothsy pipeline, mock mode and try-on routes`.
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
