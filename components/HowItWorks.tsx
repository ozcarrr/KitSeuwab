import Link from "next/link";

const STEPS = [
  { title: "Browse", text: "Find a vintage kit from a collector, anywhere in the world." },
  { title: "Try it on", text: "See it on your own photo or on a fictional AI model. Free, about half a minute." },
  { title: "Buy from the collector", text: "Contact the seller directly. Your saved try-ons wait in your locker." },
];

/** Short onboarding strip on the home page: three steps for shoppers, one for sellers. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-heading" className="mb-10">
      <h2 id="how-heading" className="mb-4 font-display text-2xl font-bold uppercase">
        How it works
      </h2>
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <li key={s.title} className="sticker flex gap-3 p-4">
            <span
              aria-hidden="true"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink font-display text-sm font-bold text-paper"
            >
              {i + 1}
            </span>
            <span>
              <span className="block font-semibold">{s.title}</span>
              <span className="mt-0.5 block text-sm text-ink-soft">{s.text}</span>
            </span>
          </li>
        ))}
        <li className="flex flex-col justify-center gap-2 rounded-[14px] border-2 border-dashed border-ink/30 p-4">
          <span className="block font-semibold">Got an old kit?</span>
          <span className="block text-sm text-ink-soft">List it in a few minutes. Shoppers can try it on before they buy.</span>
          <Link
            href="/sell"
            className="inline-flex min-h-11 items-center self-start font-semibold text-teal underline underline-offset-4 hover:text-teal-deep"
          >
            Sell a kit →
          </Link>
        </li>
      </ol>
      <p className="mt-3 text-sm text-ink-soft">
        <strong className="font-semibold text-ink">Hackathon demo:</strong> no real payments or accounts. &ldquo;Contact
        seller&rdquo; is not a real checkout.
      </p>
    </section>
  );
}
