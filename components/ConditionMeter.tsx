import { CONDITIONS, type Condition } from "@/lib/listings";

const NOTES: Record<Condition, string> = {
  Excellent: "Like new. No visible wear.",
  "Very good": "Light signs of wear, nothing that shows when worn.",
  Good: "Visible wear such as fading or pilling, all described.",
  Fair: "Clear wear or repairs, all described. Priced to match.",
};

export function ConditionMeter({ condition, withNote = false }: { condition: Condition; withNote?: boolean }) {
  const level = CONDITIONS.indexOf(condition) + 1;
  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="flex gap-1" aria-hidden="true">
          {CONDITIONS.map((c, i) => (
            <span
              key={c}
              className={`h-2 w-4 rounded-full ${i < level ? "bg-teal" : "bg-ink/15"}`}
            />
          ))}
        </span>
        <span className="text-sm font-medium">
          {condition}
          <span className="sr-only"> ({level} of {CONDITIONS.length})</span>
        </span>
      </div>
      {withNote && <p className="mt-1 text-sm text-ink-soft">{NOTES[condition]}</p>}
    </div>
  );
}
