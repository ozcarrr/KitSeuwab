# KitSeuwab

A peer-to-peer resale marketplace for vintage football kits. You can try on every listing before
you buy it, using the [Clothsy AI](https://clothsyai.fabricvton.com/docs/api) virtual try-on API.
Each club is shown by its name in its original language and script.

Built for HackTheFashion Global'26 (track: Fashion for Everyone, circular fashion).
**All clubs in the seed catalog are fictional.** Demo models are fictional, AI-generated adults.

> Work in progress. Setup, architecture and the "API usage depth" section are completed in P7.

## Local dev

```sh
cp .env.example .env.local   # MOCK_MODE=true by default: no key needed, no credits spent
npm install
npm run dev
```

Try the pipeline in mock mode:

```sh
curl -F consent=true -F clickId=click12345 -F personPreset=model-a \
     -F listingId=shiokaze-1994-home -F mockScenario=success http://localhost:3000/api/tryon
# → {"jobId":"mock_success_…"}; poll it:
curl -i http://localhost:3000/api/tryon/<jobId>
curl http://localhost:3000/api/credits
```

## API routes
| Route | Purpose |
|---|---|
| `POST /api/tryon` | Checks consent and budget, uploads the photo, dedupes, then calls `create()` with a per-click idempotency key. Returns `{ jobId }`. |
| `GET /api/tryon/[id]` | Makes one `retrieve()` call. On success it relays the result image bytes unchanged, which keeps the embedded XMP AI label. |
| `GET /api/credits` | Returns the budget status for the cost preview. |

All Clothsy access goes through `lib/clothsy.ts`. The API key stays on the server.

## Demo mode

Add `?demo=1` to any URL (or use "Turn on demo mode" in the footer) for instant, pre-generated
try-ons on the fictional demo models. `?demo=0` or the banner's "Turn off" ends it; it lasts for the tab.
Results are listed in `data/demo-results.json` and stored unchanged in `public/demo/` (the
Clothsy XMP AI label stays inside). `npm run check:demo` validates the list and reports the label.
While the list is empty, the banner says so and every try-on runs as usual.

## Deploy to Vercel (checklist)

1. **Import** the GitHub repo in Vercel (New Project → Import). Framework: Next.js, defaults are fine.
2. **Environment variables** (Project → Settings → Environment Variables, scope *Production*).
   Set them *before* the first production build: `PUBLIC_BASE_URL` is also used at build time for
   Open Graph URLs, `robots.txt` and the sitemap.
   | Variable | Value |
   |---|---|
   | `MOCK_MODE` | `true` until the API key has been tested; then `false` |
   | `CLOTHSY_API_KEY` | the `clothsy_live_…` key (only needed when `MOCK_MODE=false`) |
   | `MAX_LIVE_TRYONS` | e.g. `50` (per warm instance; `0` turns live off) |
   | `CREDIT_FLOOR` | `5` in production |
   | `PUBLIC_BASE_URL` | the **production** domain, e.g. `https://kitseuwab.vercel.app` (no trailing slash, never a preview URL: preview protection blocks Clothsy's image fetch) |
3. **Function limits that matter here:** the API routes cap themselves at `maxDuration` 10 s (well
   under the Hobby maximum), with a 7 s SDK timeout and client-side polling instead of long waits.
   Function request and response bodies are capped at 4.5 MB (results over 4.4 MB fall back to a URL).
   No database or blob store is needed.
4. **Deploy**, then **verify on the production URL**:
   - `/api/credits` returns `"mode":"mock"` (or `"live"` with sensible `credits`/`spendable` once live).
   - Open a kit, choose a demo model, tick consent, "Create my try-on": a mock result (watermarked
     MOCK) appears with the AI-generated badge, and "Save to locker" shows it in `/locker`.
   - `/?demo=1` shows the demo banner; with pre-generated results, models marked "Instant" open at once
     and the browser makes no `/api/tryon` request.
   - The page source has `og:image` on the production domain; `/robots.txt` and `/sitemap.xml` load.
   - Response headers include `X-Frame-Options: DENY` and `Permissions-Policy`.

## License
MIT
