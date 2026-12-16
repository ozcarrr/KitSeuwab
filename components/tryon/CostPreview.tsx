import type { UseBudget } from "@/lib/tryon/types";

/** Whether the budget allows a new try-on. On fetch errors we let the server decide. */
export function budgetBlocks(budget: UseBudget): boolean {
  const s = budget.status;
  return !!s && s.mode === "live" && !s.liveEnabled;
}

function friendlyReason(reason?: string): string {
  if (reason && /reserve|credit/i.test(reason)) return "We've used today's try-on allowance.";
  if (reason && /cap/i.test(reason)) return "We've hit the try-on limit for now.";
  return "Try-ons are paused for a moment.";
}

/** One-line cost note shown next to the Create button. */
export function CostPreview({ budget, instant = false }: { budget: UseBudget; instant?: boolean }) {
  const s = budget.status;
  if (instant) {
    return (
      <span className="inline-flex items-center gap-2 text-sm text-ink-soft">
        <span className="rounded bg-mustard/25 px-1.5 py-0.5 font-mono text-[11px] uppercase text-ink">Demo</span>
        Pre-generated · no credits used
      </span>
    );
  }
  if (budget.loading && !s) {
    return (
      <span className="inline-flex items-center gap-2" aria-label="Checking try-on availability">
        <span className="h-3.5 w-40 animate-pulse rounded-full bg-ink/10" />
      </span>
    );
  }
  if (!s) {
    return <span className="text-sm text-ink-faint">Uses 1 try-on credit if it works.</span>;
  }
  if (s.mode === "mock") {
    return (
      <span className="inline-flex items-center gap-2 text-sm text-ink-soft">
        <span className="rounded bg-ink/10 px-1.5 py-0.5 font-mono text-[11px] uppercase">Mock</span>
        no credits used
      </span>
    );
  }
  if (!s.liveEnabled) {
    return (
      <span className="text-sm text-stamp">
        {friendlyReason(s.reason)} Please come back a bit later, or browse the catalog meanwhile.
      </span>
    );
  }
  return (
    <span className="text-sm text-ink-soft">
      Uses {s.costPerTryOn === 1 ? "1 try-on credit" : `${s.costPerTryOn} try-on credits`}
      {s.spendable != null && <span className="text-ink-faint"> · {s.spendable} left today</span>}
    </span>
  );
}
