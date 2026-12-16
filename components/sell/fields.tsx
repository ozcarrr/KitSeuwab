import type { ReactNode } from "react";

/** Shared form styling for the sell flow. Inputs are 44 px tall and use 16 px text (no iOS zoom). */
export const inputClass =
  "min-h-11 w-full rounded-lg border-[1.5px] border-ink/20 bg-card px-3 py-2 text-base placeholder:text-ink-faint aria-[invalid=true]:border-stamp";

/** A radio input styled as a chip: the real input stays focusable for keyboards and screen readers. */
export const radioChipClass =
  "chip min-h-11 cursor-pointer select-none has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal";

export function describedBy(id: string, opts: { hint?: boolean; error?: string | null }): string | undefined {
  const ids = [opts.hint ? `${id}-hint` : "", opts.error ? `${id}-error` : ""].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

export function FieldError({ id, error }: { id: string; error?: string | null }) {
  if (!error) return null;
  return (
    <p id={`${id}-error`} className="flex items-start gap-1.5 text-sm font-medium text-stamp">
      <span aria-hidden="true">!</span>
      {error}
    </p>
  );
}

export function Hint({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={`${id}-hint`} className="text-sm text-ink-soft">
      {children}
    </p>
  );
}

/** Label + control + hint + error, wired with htmlFor/aria-describedby by the caller. */
export function Field({
  id,
  label,
  optional,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
        {optional && <span className="ml-1.5 text-sm font-normal text-ink-faint">(optional)</span>}
      </label>
      {hint && <Hint id={id}>{hint}</Hint>}
      {children}
      <FieldError id={id} error={error} />
    </div>
  );
}

/** Numbered card for one step of the form. */
export function FormSection({
  n,
  id,
  title,
  intro,
  children,
}: {
  n: number;
  id: string;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-title`} className="sticker grid gap-5 p-5 sm:p-7">
      <div>
        <h2 id={`${id}-title`} className="flex items-baseline gap-3 font-display text-xl font-bold uppercase tracking-wide">
          <span aria-hidden="true" className="font-mono text-sm text-ink-faint">
            {String(n).padStart(2, "0")}
          </span>
          {title}
        </h2>
        {intro && <div className="mt-1.5 text-sm text-ink-soft">{intro}</div>}
      </div>
      {children}
    </section>
  );
}
