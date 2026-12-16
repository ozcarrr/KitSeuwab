# KitSeuwab

**A peer-to-peer resale marketplace for vintage football kits. Try every kit on with AI before you buy it.**

- **Live demo:** https://kitseuwab.vercel.app
- **Demo mode (instant, no credits):** https://kitseuwab.vercel.app/?demo=1
- **Repo:** https://github.com/ozcarrr/KitSeuwab
- **Hackathon:** HackTheFashion Global'26, track **Fashion for Everyone** (circular fashion).
- **Try-on engine:** the [Clothsy AI](https://clothsyai.fabricvton.com/docs/api) virtual try-on API, through its official Node SDK `clothsy-ai`.

> **Honesty line.** Every club in the catalog is fictional. The demo models are fictional, AI-generated adults.
> The deployed site runs in **mock mode** today: try-ons return a watermarked "MOCK RESULT" image and spend no credits.
> Live Clothsy try-ons switch on after the first live test. `TODO (after P1)`

## Screenshots

Mock mode, local production build. Shiokaze United and demo models A and B have photos (fictional, AI-generated, logo-free). The other kits still show drawn illustrations.
These will be refreshed with more kit photos and live results. `TODO (after P1)`

| Catalog (desktop) | Catalog (mobile) | Kit page |
|---|---|---|
| ![Catalog with fictional kits](docs/screenshots/home-desktop.png) | ![Catalog on a phone](docs/screenshots/home-mobile.png) | ![Kit page with a Japanese club name](docs/screenshots/kit-page.png) |

| Try-on setup | Try-on result (mock) | Locker compare |
|---|---|---|
| ![Choose a model and give consent](docs/screenshots/tryon-setup.png) | ![Before/after slider with AI badge](docs/screenshots/tryon-result.png) | ![Three saved try-ons side by side](docs/screenshots/locker-compare.png) |

| Share card | Sell form |
|---|---|
| ![Share card with burned-in AI badge](docs/screenshots/share-card.png) | ![Sell a kit form](docs/screenshots/sell-form.png) |

## Judge test path (2 minutes)

1. Open https://kitseuwab.vercel.app. Browse the catalog. Search `潮風` or `ακτη`: names match in their original script and without accents.
2. Open any kit, for example **潮風ユナイテッド / Shiokaze United**.
3. Click **Try it on**. Read the 3-step intro, then click **Got it**.
4. Pick the **first demo model** (fictional, AI-generated).
5. Tick the consent box. **Create my try-on** stays disabled until you do.
6. Click **Create my try-on**. Watch the progress view, then the result with the **AI-GENERATED** badge and a before/after slider.
7. Click **Save to locker**.
8. Repeat steps 2–7 on a second kit. Then open **Locker** (top right). Tick **Compare** on 2–3 try-ons, then click **Compare** in the bar at the bottom.
9. Click **Back to your locker**, then **View** on one try-on, then **Share card**.
10. Click **Sell a kit** (top right). Fill the form with a photo of any plain T-shirt (no people), then click **Publish my kit**. Click **Try it on** on its new page.

**What you will see:**

| Mode | When | Try-on result |
|---|---|---|
| Mock | Now (deployed with `MOCK_MODE=true`) | A watermarked SVG "MOCK RESULT", no credits, about 5 s |
| Demo (`?demo=1`) | Now: banner says no pre-generated results yet | Real Clothsy files loaded instantly. `TODO (after P1)` |
| Live | After the first live test | A real Clothsy image, 1 credit, within the reserve. `TODO (after P1)` |

## What it does

- **Catalog.** 8 fictional clubs from 8 countries. Each name is shown in its original script (Japanese, German, Spanish, Italian, Greek, Korean, Portuguese, Arabic) with a romanization. Arabic is laid out right to left.
- **Search and filters.** Era, size, price band, country and sort live in the URL, so a filtered view can be shared. Search ignores case and accents and matches the original name, the romanization, country, year and city.
- **Try-on.** On a fictional demo model or on your own photo. Before/after slider, AI badge, download.
- **Sell.** List your own kit with up to 4 photos. Shoppers can try it on from your front photo.
- **Locker.** Saved try-ons on your device. Compare 2–3 side by side. Make a share card. Download the original file.
- **Demo mode.** `?demo=1` loads pre-generated results instantly, with no API call. The results are added after the first live test.

## Clothsy API usage depth

All Clothsy access goes through one server-only module, [`lib/clothsy.ts`](lib/clothsy.ts). The API key never reaches the browser. The SDK calls used are `tryons.create`, `tryons.retrieve`, `images.upload` and `account.credits`.

| Feature | How | Where |
|---|---|---|
| **Create + poll, never block** | `POST /api/tryon` calls `tryons.create()` and returns `{ jobId }` (202). `GET /api/tryon/[id]` makes exactly one `tryons.retrieve()` per call; the browser loops. The SDK's `waitFor`/`run` helpers are never used, so each request stays under the route's `maxDuration = 10` s. The client is built with `timeoutMs: 7000, maxRetries: 1`. | `lib/clothsy.ts`: `getClient`, `startTryOn`, `pollTryOn`; `app/api/tryon/route.ts`, `app/api/tryon/[id]/route.ts` |
| **Client polling** | First poll after 2.5 s, then every 2.5 s; after 20 s the gap grows ×1.25 up to 5 s. Gives up at 90 s (`TIMEOUT`). A poll 429 waits `Retry-After`. Up to 3 transient poll failures in a row are tolerated. | `lib/tryon/useTryOn.ts`: `pollUntilDone` |
| **Per-click idempotency** | The browser makes one `clickId` per click. The server sends `idempotencyKey: "ks_<clickId>"` to `create()`. Retrying the **same** click (network error, 429 or server error before a job id) re-POSTs the same id, so it is never charged twice. After a job **failed** (Clothsy refunds it), "Try again" makes a **new** click id. A transient error while polling resumes the same job. | `lib/tryon/useTryOn.ts`: `newClickId`, `retry`; `lib/clothsy.ts`: `startTryOn` (`IDEMPOTENCY_RE`) |
| **Typed errors → status + safe copy** | SDK error classes are mapped to HTTP codes and shopper-safe text: `RateLimitError` → 429 + `Retry-After`; `InsufficientCreditsError` → 402; `ValidationError` → its status, with photo or kit hints for `PERSON_PHOTO_REJECTED` / `GARMENT_REJECTED`; `AuthenticationError` → 503 (logged, never shown); `ServerError` → 502; `ConnectionError` → 504; `TryOnFailedError` / `TryOnTimeoutError` → 422; any other `ClothsyError` → its status. Text comes from the SDK's `friendlyMessage()` or our own. Stacks and keys never leak. The client sorts codes into photo, budget and retryable branches. | `lib/clothsy.ts`: `toApiError`, `GuardError`; `lib/tryon/api.ts`: `tryOnError`, `errorFromResponse` |
| **Result relay keeps the AI label** | Clothsy's AI label is an XMP block inside the image (IPTC DigitalSourceType `compositeWithTrainedAlgorithmicMedia`). The server downloads `resultUrl` and returns the **bytes unchanged**, with `X-Tryon-Status: success`, `X-AI-Generated: true` and `X-AI-Label: xmp-verified \| not-detected \| mock` (a byte search for the marker). The browser stores the Blob as received, never re-encoded. | `lib/clothsy.ts`: `downloadResult`, `containsBytes`; `lib/tryon/api.ts`: `pollTryOn` |
| **4.4 MB fallback** | Vercel caps function bodies at 4.5 MB. A result over 4.4 MB is returned as JSON `{ status: "success", resultUrl }` and the browser loads it directly. Untested: mock mode can't produce it. | `lib/clothsy.ts`: `MAX_RELAY_BYTES`, `downloadResult`; `lib/tryon/api.ts`: `fetchRemoteResult` |
| **Dedupe** | Key = sha256(person reference + garment reference). A person photo is referenced by sha256 of its bytes; a seed kit by its path, a user kit by sha256 of its bytes. The try-on id is kept 23 h (results live 24 h), so the same photo + kit reuses it with a free `retrieve()`. A failed job is forgotten so the shopper can retry. In-memory, per warm instance. | `lib/clothsy.ts`: `refFor`, `dedupeGet`, `dedupeForget`, `DEDUPE_TTL_MS` |
| **Status memo (rate limits)** | Clothsy's docs list a limit of 60 status checks per minute per account. `retrieve()` results are memoized for 2 s per id, so several tabs share one call. | `lib/clothsy.ts`: `statusMemo`, `STATUS_MEMO_MS` |
| **Credit budget** | Three layers: (1) `MOCK_MODE` is on unless exactly `"false"`; (2) `MAX_LIVE_TRYONS` is a per-instance fuse (0 = live off); (3) before **every** live start, a fresh `account.credits()` call refuses if the start would go below `CREDIT_FLOOR`. Refusals return 503 `LIVE_DISABLED` or 402 `BUDGET_RESERVED` before any upload. `GET /api/credits` feeds the "1 credit" cost line. | `lib/clothsy.ts`: `getConfig`, `assertLiveBudget`, `remainingCredits`, `getBudgetStatus`; `app/api/credits/route.ts`; `lib/tryon/useBudget.ts` |
| **Ledger** | Every live, credit-relevant event (`create`, `dedupe_hit`, `success`, `failed_refunded`, `refused`) is logged as `[clothsy-ledger] {...}`. In `next dev` it is also appended to `.ledger.local.jsonl` (gitignored). The human ledger is in [RUNNING.md](RUNNING.md). | `lib/clothsy.ts`: `ledger` |
| **Uploads vs URLs** | Shopper photos and seller kit photos are always sent with `images.upload()` (free) and passed as `{ imageId }`. Seed kits and demo models go by URL (`{ url }`) when there is an https public origin: `PUBLIC_BASE_URL`, or on Vercel the production domain (`VERCEL_PROJECT_PRODUCTION_URL`). Locally they are read from `/public` and uploaded. Use the **production** domain: Vercel preview protection would make Clothsy's fetch fail. Seed garments are resolved on the server; the browser can't send a garment URL. | `lib/clothsy.ts`: `toImageSource`, `publicBaseUrl`; `app/api/tryon/route.ts`: `readGarment` |
| **Input checks** | Magic bytes (JPEG/PNG) are sniffed on the server; the browser MIME type is not trusted. Over the SDK's `MAX_IMAGE_BYTES` → 413. The kit title (placement hint) is trimmed to 120 chars. | `lib/clothsy.ts`: `sniffImageType`, `assertUsableImage`, `startTryOn` |
| **Consent** | The UI checkbox ("I'm 18 or older…") must be ticked before Create is enabled. The server refuses anything but the literal form value `consent=true` (403) and only ever sends `consent: true` to Clothsy. | `components/tryon/SetupView.tsx`; `lib/clothsy.ts`: `startTryOn` |
| **Photo prep in the browser** | Decode with `createImageBitmap(..., { imageOrientation: "from-image" })`, reject a short side under 400 px, redraw at ≤ 1600 px, export JPEG 0.9 → 0.8 → 0.7 until ≤ 4 MB. The canvas redraw strips EXIF and GPS. Prepared once per click; retries resend the same bytes. Seller photos use the same step. | `lib/tryon/prepare-image.ts`: `prepareImage`; `lib/sell/prepare-garment.ts` |
| **Mock mode** | Same code paths, real SDK error classes, zero credits. Pick a scenario with the `mockScenario` form field (or the DEV select in the dialog): `success`, `slow`, `failed`, `stuck`, `person_rejected`, `garment_rejected`, `rate_limited`, `no_credits`. | `lib/clothsy.ts`: `MOCK_SCENARIOS`, `mockStart`, `mockPoll`; `components/tryon/MockScenarioSelect.tsx` |
| **Demo mode** | Pre-generated Clothsy results are static files in `public/demo/`, listed in `data/demo-results.json`. The browser fetches the file and keeps its bytes (no API call, no credit), then checks the XMP marker. `npm run check:demo` validates the list. | `lib/tryon/useTryOn.ts`: `loadDemoResult`; `lib/demo/demo.ts`: `hasAiXmpMarker`; `scripts/check-demo.mjs` |
| **Share card has its own AI metadata** | The card is a new 1080×1350 PNG, so Clothsy's XMP doesn't carry over. It gets a burned-in "AI-GENERATED TRY-ON" badge **and** our own XMP in an iTXt chunk (`XML:com.adobe.xmp`, right after IHDR, CRC-32 in TypeScript) declaring IPTC `compositeWithTrainedAlgorithmicMedia`. "Download original" gives the untouched Clothsy file. | `lib/locker/share-card.ts`: `renderShareCard`, `buildAiXmp`, `insertXmpIntoPng` |

## Architecture

```mermaid
flowchart LR
  subgraph Device["Shopper's browser (no account)"]
    UI["Next.js pages<br/>catalog, kit, sell, locker"]
    PREP["Photo prep<br/>upright, EXIF/GPS stripped, max 1600 px"]
    LS[("localStorage<br/>locker list, own listings")]
    IDB[("IndexedDB<br/>result images, kit photos")]
  end
  subgraph Server["Next.js on Vercel (no database)"]
    START["POST /api/tryon"]
    POLL["GET /api/tryon/[id]"]
    CRED["GET /api/credits"]
    LIB["lib/clothsy.ts<br/>guards, dedupe, ledger, mock"]
    STATIC["/public<br/>models, garments, demo"]
  end
  CLOTHSY["Clothsy AI API"]

  UI --> PREP --> START
  UI -->|"poll every 2.5-5 s"| POLL
  UI --> CRED
  START --> LIB
  POLL --> LIB
  CRED --> LIB
  LIB -->|"images.upload, tryons.create, tryons.retrieve, account.credits"| CLOTHSY
  CLOTHSY -->|"fetches seed images by URL"| STATIC
  POLL -->|"image bytes unchanged"| UI
  UI --> LS
  UI --> IDB
```

- **No database, no accounts.** Seed listings are `data/listings.json`. Seller listings, the locker and the seller profile live in the shopper's browser.
- **One Clothsy module.** `lib/clothsy.ts` is `server-only`. Nothing in `.env` is `NEXT_PUBLIC_`.
- **Stateless-friendly.** In-memory maps (dedupe, status memo, start counter) are best-effort per warm instance. The hard guarantees are Clothsy's idempotency keys and the live `account.credits()` floor check.
- **Static first.** Catalog, kit pages, locker and sell are prerendered. Only the three API routes run on demand.
- **Shared IndexedDB opener.** `lib/idb.ts` opens database `kitseuwab` v2 with stores `results` and `garments`.
- **Cross-tab sync.** Locker and listings update across tabs with the `storage` event.
- **Security headers** in `next.config.ts`: nosniff, Referrer-Policy, Permissions-Policy, `X-Frame-Options: DENY`, a minimal CSP.

## Privacy, consent and AI labelling

- **Adults only.** The consent box says: 18 or older, the photo shows you or an adult who agreed, and you have the right to use it.
- **Your own photo is never stored.** It goes to Clothsy only to make the preview. The server keeps no copy. The locker saves only the AI result (`personRef` is `preset:<id>` or `upload`).
- **Nothing personal on the server.** No accounts, emails or payments. Sellers give a nickname and a city only.
- **Location data is removed** from every photo before upload (canvas redraw).
- **AI badge everywhere** a result appears: dialog, locker, compare, share card. Alt text starts with "AI-generated try-on preview".
- **Machine-readable label.** Clothsy's XMP label stays inside the result bytes. The share card carries our own IPTC XMP.
- **Fictional only.** Clubs, crests and models are invented. No real clubs, brands or players.

## Credit budget

The hackathon gives **100 Clothsy credits** in total. 1 successful try-on = 1 credit; failed ones are refunded by Clothsy.

| Use | Budget | Spent |
|---|---|---|
| Development tests | ≤ 15 | 0 |
| Pre-generated demo results | ~6 | 0 |
| Video takes | ~10 | 0 |
| **Judge reserve** | **≥ 50** | – |

How it is enforced: mock by default, the `MAX_LIVE_TRYONS` fuse, and the `CREDIT_FLOOR` check with `account.credits()` before every live start (see the table above). During development the floor is 85 (as in `.env.example`), which protects the judge reserve. Production uses 5. Dedupe and idempotency keys stop repeat charges. The ledger lives in [RUNNING.md](RUNNING.md).

## Run it locally

Needs Node.js 20.9+ and npm. Mock mode needs **no key** and spends **no credits**.

```sh
git clone https://github.com/ozcarrr/KitSeuwab.git
cd KitSeuwab
npm install
npm run dev          # http://localhost:3000, mock mode by default
```

`cp .env.example .env.local` is optional in mock mode. Every variable has a safe default.

| Variable | Default | Meaning |
|---|---|---|
| `CLOTHSY_API_KEY` | – | Secret key (`clothsy_live_...`). Not needed in mock mode. |
| `MOCK_MODE` | `true` | Mock unless exactly `false`. |
| `MAX_LIVE_TRYONS` | `0` | Live starts per warm server instance. `0` = live off. |
| `CREDIT_FLOOR` | `85` in `.env.example`, `5` if unset | Refuse live starts that would drop credits below this. |
| `PUBLIC_BASE_URL` | empty | Production https origin. Used for metadata and for handing seed images to Clothsy by URL. If empty, Vercel's production domain is used; locally, seed images are uploaded from `/public`. |

| Script | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the build |
| `npm run lint` | ESLint |
| `npm run check:demo` | Validate `data/demo-results.json` and the files in `public/demo/` (read-only, no API calls) |

**Try the API in mock mode:**

```sh
curl -F consent=true -F clickId=click12345 -F personPreset=model-a \
     -F listingId=shiokaze-1994-home -F mockScenario=success http://localhost:3000/api/tryon
# → {"jobId":"mock_success_…","mode":"mock","deduped":false}

curl -i http://localhost:3000/api/tryon/<jobId>
# → {"status":"pending"} for ~5 s, then the SVG with X-Tryon-Status: success, X-AI-Label: mock

curl http://localhost:3000/api/credits
# → {...,"mode":"mock","liveEnabled":false,"credits":null,...}
```

Swap `mockScenario` to see each branch: `rate_limited` → 429 with `Retry-After: 5`; `no_credits` → 402; `person_rejected` → 422 with a photo hint. Leaving out `consent=true` → 403.

| Route | Purpose |
|---|---|
| `POST /api/tryon` | Multipart: `consent`, `clickId`, `person` file or `personPreset`, `listingId` or `garment` file + `garmentTitle`, optional `mockScenario`. Returns 202 `{ jobId, mode, deduped }`. |
| `GET /api/tryon/[id]` | One `retrieve()`. Pending/failed → JSON; success → image bytes unchanged. |
| `GET /api/credits` | Budget status for the cost line. |

## Deploy

See **[docs/DEPLOY.md](docs/DEPLOY.md)**: Stage A in mock mode (no key), Stage B live with the credit guards.

## Project structure

```text
app/
  api/tryon/route.ts        start a try-on
  api/tryon/[id]/route.ts   poll one try-on, relay the image
  api/credits/route.ts      budget status
  kits/[id]/  kit/  locker/  sell/   pages
components/
  tryon/  locker/  sell/  catalog/  kit/
lib/
  clothsy.ts                the only Clothsy client (server-only)
  tryon/                    browser pipeline: api, useTryOn, prepare-image, locker
  locker/                   share card, entry resolution
  sell/                     seller listings and photos
  demo/                     demo mode
  idb.ts                    shared IndexedDB opener
data/
  listings.json             8 fictional seed kits
  demo-results.json         pre-generated results (empty until P1)
public/
  models/  garments/  demo/
scripts/check-demo.mjs
docs/  DEPLOY.md  DEVPOST.md  VIDEO.md  screenshots/
```

## Tech stack

Next.js 16.5.2 (App Router, Cache Components) · React 19.3.1 · TypeScript · Tailwind CSS 4.3.3 · `clothsy-ai` 0.1.1 SDK · Vercel Hobby. No other runtime dependencies.

## Limitations

- Seller listings and the locker are **per browser**. Other people can't see your listing.
- **No payments.** "Contact seller (demo)" sends nothing.
- **Demo results are pending.** `data/demo-results.json` is empty. `TODO (after P1)`
- **Live try-on is not yet verified** on production. `TODO (after P1)`
- **Only one kit has a photo so far** (Shiokaze United). The other 7 show drawn illustrations, and demo model C is a placeholder, until AI-generated, logo-free images are added. `TODO (after P1)`
- Not tested on Safari. The over-4.4 MB result fallback is untested.

## Licence and credits

[MIT](LICENSE).

All clubs, crests and kits are fictional. Any resemblance to a real club is accidental.
Demo models are fictional, AI-generated adults. Try-on images are AI-generated by Clothsy AI and labelled as such.
