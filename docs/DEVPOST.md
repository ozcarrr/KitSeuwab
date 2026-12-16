# KitSeuwab: Devpost submission draft

**Tagline (≤ 200 chars):**
A peer-to-peer marketplace for vintage football kits where every listing can be tried on with AI before you buy, and every club keeps its name in its own script.

**Track:** Fashion for Everyone

**Links**
- Live demo: https://kitseuwab.vercel.app
- Demo mode (instant, no credits): https://kitseuwab.vercel.app/?demo=1
- Code: https://github.com/ozcarrr/KitSeuwab
- Video: `TODO (after P1)`

---

## Inspiration

Old football shirts are some of the most loved second-hand clothes there are. They are also hard to buy.
The best ones sit in drawers on the other side of the world. Sizes changed over the decades. You can't try a shirt on through a screen, so people guess, buy, and send it back. Returns across borders cost money and carbon.

We wanted the second life of a kit to be as easy as the first. And we wanted every club to keep its real identity: a Japanese club named in Japanese, an Arabic one in Arabic, not squeezed into English.

I'm a solo builder from Chile. Football shirts travel well; buying them shouldn't be a gamble.

## What it does

- **Browse** a catalog of vintage kits: 8 fictional clubs from 8 countries. Each club is shown in its original script with a romanization. Search works in any script and ignores accents.
- **Try it on.** Pick a fictional AI-generated model or upload your own photo, tick the consent box, and get an AI try-on. A before/after slider shows the change. Every result carries an "AI-generated" badge.
- **Save to your locker.** Compare 2–3 kits side by side. Make a share card. Download the original file.
- **Sell a kit.** List your own shirt with photos, no account needed. Shoppers can try it on right away.
- **Demo mode** (`?demo=1`) loads pre-generated try-ons instantly, so anyone can explore without spending credits. The results are added after the first live test.

All clubs and models are fictional. There are no real payments.

## How we built it

- **Next.js 16** (App Router) with React 19, TypeScript and Tailwind CSS 4, deployed on **Vercel Hobby** for $0.
- **Clothsy AI** through its official Node SDK, in one server-only module (`lib/clothsy.ts`). The key never reaches the browser.
- **Create, then poll.** The start route calls `tryons.create()` and returns a job id. The poll route calls `tryons.retrieve()` once per request, and the browser loops with backoff. No request waits for the AI, so every route stays under 10 s.
- **No double charges.** Each click gets an id, sent to Clothsy as the idempotency key `ks_<clickId>`. A retried click reuses it. Same photo + same kit within 23 h reuses the earlier result (per server instance).
- **Credit guards.** Mock mode by default, a per-instance cap, and a fresh `account.credits()` check before every live start that keeps a reserve for judges.
- **Typed errors.** Each SDK error class maps to an HTTP status and plain, friendly copy (photo problem, busy, out of credits).
- **AI label kept intact.** The result image is relayed byte for byte, so Clothsy's embedded XMP label survives. The share card is a new PNG, so we write our own IPTC "AI-generated" XMP chunk into it.
- **Privacy on the device.** Photos are straightened and stripped of EXIF/GPS in the browser before upload. The locker and seller listings live in localStorage and IndexedDB. There is no database and no account.
- **Mock mode** with 8 scenarios that throw the real SDK error classes, so every error branch was built and tested without spending a credit.

## Challenges we ran into

- **Serverless time limits.** A try-on takes longer than a request may run. Splitting it into create + poll, with short SDK timeouts, solved it.
- **Credits are scarce** (100 in total). We built mock mode first, designed the whole UI against it, and made live calls only with guards and a ledger.
- **Keeping the AI label.** Any canvas re-encode drops the file's metadata. We had to keep the original bytes end to end and add our own label where a re-encode is unavoidable.
- **Many scripts in one layout.** Japanese, Greek, Korean and right-to-left Arabic names in cards, headings and the share card, with wrapping that doesn't break.
- **Phone photos.** Rotated images, huge files and hidden GPS data had to be fixed before upload, and HEIC files needed a clear message.

## Accomplishments that we're proud of

- A complete product loop: browse, try on, save, compare, share, sell.
- Retries that can never charge twice, and a credit floor that is checked live before every start.
- Honest AI labelling everywhere: visible badges, kept XMP, our own XMP on the share card.
- Accessible by design: 44 px tap targets, keyboard focus handling, reduced-motion support, checked contrast.
- $0 to run and nothing personal stored on a server.

## What we learned

- Design the failure states first. The mock scenarios made the error copy and recovery paths much better.
- Idempotency keys are the simplest way to make paid API calls safe to retry.
- Provenance metadata is fragile. It needs care at every step that touches the image.
- Respecting a name in its own script is a small detail that makes a catalog feel global.

## What's next

- Real seller accounts and a shared database, so listings are visible to everyone.
- Safe payments and shipping between countries.
- Size guidance from the try-on (era-specific cuts).
- More languages for the interface, not only for club names.
- Verified live results in demo mode and real kit photos. `TODO (after P1)`

## Built with

Next.js · React · TypeScript · Tailwind CSS · Clothsy AI (`clothsy-ai` SDK) · Vercel · IndexedDB · localStorage

---

**Note for the form:** the demo currently runs in mock mode. Update the honesty line and the video link after the first live test. `TODO (after P1)`
