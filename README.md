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

## License
MIT
