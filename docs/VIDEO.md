# KitSeuwab: demo video plan

**Target length:** about 2:00 (hard limit 3:00). Screen recording plus voice-over, in English.
**Video link:** `TODO (after P1)`

## Rules (read before recording)

| Rule | Why |
|---|---|
| Only fictional kits, clubs and the fictional AI-generated models | No real jerseys, brands, crests, sponsors or players on screen, ever |
| No copyrighted music | Use silence, or a royalty-free / CC0 track you pick yourself |
| No personal data on screen | No email, no account names, no browser profile picture, no notifications |
| No secrets on screen | Close terminals, `.env.local`, the Vercel dashboard and devtools before recording |
| The live take uses a demo model | Not a real person's photo |
| The sell-flow photo is a plain shirt | No logos, crests or people in it |
| Say what is AI | The badge is visible in every result shot; say "AI-generated" out loud once |

## Script

| Time | On screen | Voice-over |
|---|---|---|
| 0:00–0:12 | Home page, slow scroll over the kit grid | "Vintage football shirts are loved all over the world. But buying one from another country is a gamble." |
| 0:12–0:22 | Hover a few cards; open a kit page | "Sizes changed over the decades. You can't try a shirt on through a screen. So people guess, and send it back." |
| 0:22–0:35 | Type `潮風` in search, then `ακτη`; show the Arabic name right to left | "KitSeuwab is a marketplace for vintage kits. Every club keeps its name in its own script. Search works in any of them." |
| 0:35–0:45 | Kit page → **Try it on** → **Got it** → pick the first demo model → tick consent | "Every listing can be tried on. Pick a fictional model, or your own photo. You confirm consent first." |
| 0:45–1:05 | **LIVE** try-on: progress view, then the result with the AI badge; drag the before/after slider | "This is a live try-on with Clothsy AI. When it's ready, here's the look. Before, and after. Clearly labelled as AI-generated." |
| 1:05–1:20 | **Save to locker** → Locker → tick Compare on 3 → Compare | "Save it to your locker. Compare kits side by side, right on your device. Your own photo is never saved." |
| 1:20–1:30 | View → **Share card** | "Share a card with friends. It carries a visible AI badge and AI metadata inside the file." |
| 1:30–1:45 | **Sell a kit**: fill the form, add a front photo, publish, then **Try it on** on the new listing | "Got an old shirt? List it in a minute, no account needed. Shoppers can try it on right away." |
| 1:45–1:55 | README "Clothsy API usage depth" table, then the try-on dialog in mock mode with the DEV scenario select | "Under the hood: create and poll, so no request waits. Every click has an idempotency key, so a retry never charges twice. A live credit check keeps a reserve. And a mock mode with real error types." |
| 1:55–2:05 | Home page, logo | "Fewer returns, longer-lived shirts, and a global album where every club keeps its name. KitSeuwab. Try it before you buy it." |

## Recording tips (free tools)

- **Desktop:** OBS Studio (free). Record the browser window only, at 1920×1080, 30 fps. Use a clean browser profile with no extensions or bookmarks bar.
- **Phone:** the built-in screen recorder (iOS Control Center or Android quick settings) for a short mobile shot of the catalog.
- **Voice:** record it separately with a quiet room and any headset mic. Read short sentences. Cut silences in the editor.
- **Editing:** any free editor (for example Shotcut, DaVinci Resolve or the phone's built-in editor). Speed up waiting parts and say so ("sped up").
- **Window size:** zoom the browser to 110–125% so text is readable on small screens.
- Add the demo URL as a caption at the start and the end.

## Credit plan

The video budget is **about 10 credits** out of 100 (see the ledger in [RUNNING.md](../RUNNING.md)).

1. **Rehearse in mock mode** until every click is smooth. Mock spends nothing.
2. Rehearse the sell flow and locker with mock results too. Only the 0:45–1:05 shot needs a live try-on.
3. **Before each live take, confirm it** and note it in the ledger (date, purpose "video", try-on id, credits after).
4. Reuse results: the same photo + same kit within 23 h returns the earlier result for free, so a retake of the same shot costs nothing on the same server instance.
5. Stop at 10 credits. If takes run out, use the best take or a demo-mode result and say "pre-generated".
6. The live shots are recorded after P1. `TODO (after P1)`
