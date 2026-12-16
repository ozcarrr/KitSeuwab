import { btnPrimary } from "./shared";

export const ONBOARDED_KEY = "kitseuwab.onboarded.v1";

const STEPS = [
  {
    title: "Pick a photo or a demo model",
    text: "Use a full-length photo of yourself, or one of our fictional models.",
    icon: (
      <>
        <rect x="6" y="8" width="28" height="24" rx="3" />
        <circle cx="20" cy="17" r="4" />
        <path d="M12 30c1.5-5 4.5-7 8-7s6.5 2 8 7" />
      </>
    ),
  },
  {
    title: "We fit the kit with AI",
    text: "Clothsy AI dresses the photo in this exact kit. It takes about half a minute.",
    icon: (
      <>
        <path d="M14 8l-7 3-3 7 5 2 2-3v15h18V17l2 3 5-2-3-7-7-3c-1 3-3.5 4-6 4s-5-1-6-4z" />
        <path d="M31 4l1 2.5L34.5 7.5 32 8.5 31 11l-1-2.5L27.5 7.5 30 6.5z" />
      </>
    ),
  },
  {
    title: "Compare and save",
    text: "Slide between before and after, then keep it in your locker on this device.",
    icon: (
      <>
        <rect x="5" y="8" width="30" height="24" rx="3" />
        <path d="M20 5v30" />
        <path d="M15 20l-3-3m3 3l-3 3M25 20l3-3m-3 3l3 3" />
      </>
    ),
  },
];

/** First-time explainer: three steps, then "Got it". */
export function Onboarding({ onDone }: { onDone: () => void }) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="stamp">New</p>
        <h2 className="mt-3 font-display text-2xl font-bold uppercase leading-tight">How try-on works</h2>
      </div>
      <ol className="flex flex-col gap-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="sticker flex items-start gap-4 p-4">
            <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-teal/10 text-teal">
              <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                {s.icon}
              </svg>
              <span className="absolute -left-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-ink font-display text-xs font-bold text-paper">
                {i + 1}
              </span>
            </span>
            <span>
              <span className="block font-semibold">{s.title}</span>
              <span className="mt-0.5 block text-sm text-ink-soft">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="text-sm text-ink-soft">
        Every result is an AI-generated preview and is labelled that way. Fit, colour and drape may differ from the real
        kit.
      </p>
      <button type="button" className={btnPrimary} onClick={onDone} autoFocus>
        Got it
      </button>
    </div>
  );
}
