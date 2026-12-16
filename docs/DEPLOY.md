# Deploying KitSeuwab to Vercel (Hobby, $0)

This takes about 15 minutes. You will deploy twice:

1. **Stage A (today):** deploy in **mock mode**. No API key, no credits. The site is public and fully clickable.
2. **Stage B (after the key and P1):** switch production to **live**, with the credit guards set for judges.

Nothing here costs money. Vercel Hobby is free and needs no card. If any screen asks for a card or offers a
"Pro trial", skip it.

---

## Before you start

- The repo is pushed to GitHub (`ozcarrr/KitSeuwab`), and the `main` branch builds locally:
  `npm run build` and `npm run lint` both pass.
- You have a Vercel account. Sign up at vercel.com with **"Continue with GitHub"**. This links the two
  accounts, so Vercel can see your repos.
- Know these facts about Vercel Hobby:

| Hobby fact | Why it matters here |
|---|---|
| **Runtime logs are kept for 1 hour** | Live try-ons write `[clothsy-ledger]` lines to the logs. Copy them into RUNNING.md **within an hour** of a live session, or they are gone. |
| Preview deployments are behind a Vercel login ("Standard Protection") | Clothsy can't fetch images from a preview URL. Live try-ons only work on the **production domain**. |
| 100 deployments per day, 1 build at a time | Each push to `main` deploys. Don't push in a loop. |
| Function bodies up to 4.5 MB | Already handled: results over 4.4 MB are returned as a URL. |

---

## Stage A: first deploy in mock mode

### A1. Import the project
1. Go to vercel.com/new. Under **Import Git Repository**, find **KitSeuwab** and click **Import**.
   - If it isn't listed, click **Adjust GitHub App Permissions** and give Vercel access to that repo.
2. **Project Name:** `kitseuwab`. This becomes your free domain, `https://kitseuwab.vercel.app`.
   If the name is taken, Vercel adds a suffix. You'll read the real domain in step A4.
3. **Framework Preset:** Next.js, detected automatically. **Root Directory:** `./`.
   Leave **Build and Output Settings** as they are (`npm install` and `next build`).

### A2. Environment variables (on the same screen, before clicking Deploy)
Open **Environment Variables** and add:

| Key | Value (Stage A) |
|---|---|
| `MOCK_MODE` | `true` |
| `MAX_LIVE_TRYONS` | `0` |
| `CREDIT_FLOOR` | `5` |

Notes:
- **Don't add `CLOTHSY_API_KEY` yet.** Mock mode doesn't need it, and the key should exist in as few places as possible.
- **You can leave `PUBLIC_BASE_URL` out for now.** The app falls back to Vercel's production domain
  (`VERCEL_PROJECT_PRODUCTION_URL`) for social-preview links, `robots.txt`, the sitemap, and the image
  URLs sent to Clothsy. You'll set it explicitly in step A5 once you know the real domain.
- None of these are `NEXT_PUBLIC_`, so none of them reach the browser.

### A3. Deploy
Click **Deploy**. The build takes about 1 to 2 minutes. If it fails, open the build log; it is kept permanently.
The usual causes:
- A type error or lint error that also fails `npm run build` locally. Fix it, push, and Vercel redeploys.
- "Module not found" for a file that exists locally. Check that it was committed: `git status` should show it as untracked if it wasn't.

### A4. Find your real production domain
Go to **Project → Settings → Domains**. The `*.vercel.app` domain listed there is your **production domain**,
e.g. `https://kitseuwab.vercel.app`. This is the URL you give judges.

Don't use the long URLs on the Deployments page, like `kitseuwab-abc123-ozcarrr.vercel.app`. Those are
behind Vercel's login, so judges and Clothsy can't open them.

### A5. Pin `PUBLIC_BASE_URL` and redeploy
1. **Settings → Environment Variables → Add:**
   - Key: `PUBLIC_BASE_URL`
   - Value: `https://<your production domain>`, with no trailing slash.
   - Environment: **Production** only.
2. Environment variables only apply to **new** builds. Go to **Deployments**, open the top (production)
   deployment, click **⋯ → Redeploy**, and leave "use existing build cache" unticked.

### A6. Check the production site
Use a private browser window, so you see what a judge sees.

- [ ] `https://<domain>/api/credits` shows `"mode":"mock"`.
- [ ] Home page: 8 fictional kits load, and the filters work.
- [ ] Open a kit → **Try it on** → pick a demo model → tick consent → **Create my try-on**.
  A result watermarked "MOCK" appears with the **AI-generated** badge.
- [ ] **Save to locker**, then open `/locker`: the result is there and the share card downloads.
- [ ] `/sell`: publish a test kit with any photo, and check it shows in the catalog with "Your listing". Then remove it.
- [ ] `/?demo=1` shows the demo banner. Until real results exist, it says there are none yet.
- [ ] Share the URL in a chat app (or use an Open Graph checker): the preview image shows, with fictional shirts.
- [ ] `/robots.txt` and `/sitemap.xml` use your production domain.
- [ ] **On an iPhone (Safari):** run the same try-on once. Safari was never tested on Linux.

Stage A is done. Every push to `main` now redeploys production automatically, and pushes to other branches create (protected) previews.

---

## Stage B: going live (only after the key arrives and P1 passes locally)

P1 runs **locally** first, with 1 or 2 confirmed credits and `CREDIT_FLOOR=85` in `.env.local`. Only then:

### B1. Add the key, still in mock mode
**Settings → Environment Variables → Add:**
- Key: `CLOTHSY_API_KEY`
- Value: the `clothsy_live_…` key.
- Environment: **Production** only (not Preview or Development).
- Tick **Sensitive** if it's offered, so the value can't be read back in the dashboard.

### B2. Switch to live
Edit these two variables in Production:

| Key | Value (Stage B) | Why |
|---|---|---|
| `MOCK_MODE` | `false` | Turns on real try-ons. Anything other than exactly `false` keeps mock mode. |
| `MAX_LIVE_TRYONS` | `50` | Live starts allowed per warm server instance. This is a fuse, not the real limit: a new instance starts counting from zero again. |

Keep `CREDIT_FLOOR=5`. **This is the real guarantee:** before every live start, the server reads the
account balance with `account.credits()` and refuses to start if the try-on would take it below 5.

Then **Redeploy** (step A5.2).

### B3. Check that live works, spending exactly 1 credit
Ask Claude to log it in the RUNNING.md ledger before you do this.
1. `https://<domain>/api/credits` shows `"mode":"live"` and a believable `credits`/`spendable` number. This call is free.
2. Make **one** try-on on the production site with a demo model.
3. Within the hour, go to **Project → Logs**, search `clothsy-ledger`, and copy the lines into RUNNING.md.
4. Confirm the AI label survived. In the browser DevTools **Network** tab, the last `GET /api/tryon/<id>`
   response has the header `X-AI-Label: xmp-verified`. Save the result to the locker; **Download original**
   should be a JPEG.

### B4. Emergency off switch
If something looks wrong (credits dropping fast, errors), set `MOCK_MODE=true` and **Redeploy**.
That takes effect in about a minute. Already-generated results stay in people's lockers.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `/api/credits` says `mock` after you set `MOCK_MODE=false` | The variable changed but there was no new build | Redeploy (A5.2). |
| Live try-on fails with an image download error | Clothsy can't fetch the image: the URL is a preview URL, or `PUBLIC_BASE_URL` is wrong or has a trailing slash | Set `PUBLIC_BASE_URL` to the production domain (A4/A5) and redeploy. |
| "Try-ons are paused right now" | `MAX_LIVE_TRYONS=0`, or the instance used up its fuse | Raise it, or wait for a new instance. |
| "Try-ons are used up for today" | The balance is at `CREDIT_FLOOR` | Working as intended: the judge reserve is protected. |
| The production domain asks for a Vercel login | Deployment Protection is set to "All Deployments" | **Settings → Deployment Protection → Standard Protection**. |
| Link previews show `localhost` | Built before the domain was known | Set `PUBLIC_BASE_URL` and redeploy. |
| Ledger lines missing | Hobby keeps runtime logs for only 1 hour | Copy them right after each live session. |
