import { MOCK_SCENARIOS, type MockScenario } from "@/lib/tryon/types";

/** Developer-only control, rendered only in mock mode, to trigger each server outcome. One compact line. */
export function MockScenarioSelect({ value, onChange }: { value: MockScenario; onChange: (v: MockScenario) => void }) {
  return (
    <label className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-ink-soft">
      <span className="rounded bg-ink px-1 py-0.5 text-[10px] uppercase text-paper" title="Developer control (mock mode only)">
        dev
      </span>
      <span className="sr-only">Mock scenario</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as MockScenario)}
        className="h-11 max-w-36 rounded border border-dashed border-ink/40 bg-card px-1 font-mono text-[11px]"
      >
        {MOCK_SCENARIOS.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </label>
  );
}
