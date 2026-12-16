"use client";

import { useId } from "react";
import type { MockScenario, UseBudget } from "@/lib/tryon/types";
import { budgetBlocks, CostPreview } from "./CostPreview";
import { MockScenarioSelect } from "./MockScenarioSelect";
import { PersonPicker } from "./PersonPicker";
import { btnPrimary, type ChosenPerson, type DemoModelView } from "./shared";

export interface SetupViewProps {
  models: DemoModelView[];
  person: ChosenPerson | null;
  initialTab: "preset" | "file";
  onPerson: (p: ChosenPerson | null) => void;
  consent: boolean;
  onConsent: (v: boolean) => void;
  scenario: MockScenario;
  onScenario: (s: MockScenario) => void;
  budget: UseBudget;
  onCreate: (mockScenario?: MockScenario) => void;
  /** Demo mode is on for this kit (seed kits only). */
  demoOn?: boolean;
  /** Demo model ids with a pre-generated result for this kit (empty unless demo mode is on). */
  instantIds?: string[];
}

/** Choose a person, give consent, see the cost, press Create. */
export function SetupView({
  models,
  person,
  initialTab,
  onPerson,
  consent,
  onConsent,
  scenario,
  onScenario,
  budget,
  onCreate,
  demoOn = false,
  instantIds = [],
}: SetupViewProps) {
  const consentId = useId();
  // A pre-generated result needs no credits, so it works even when live try-ons are paused.
  const instant = person?.kind === "preset" && instantIds.includes(person.modelId);
  const isMock = budget.status?.mode === "mock" && !instant;
  const blocked = budgetBlocks(budget) && !instant;
  const ready = !!person && consent && !blocked;

  let hint = "";
  if (!person) hint = "Choose a demo model or a photo first.";
  else if (!consent) hint = "Tick the consent box to continue.";

  return (
    <div className="flex flex-col gap-6">
      {demoOn && (
        <p className="rounded-xl border-[1.5px] border-mustard/70 bg-mustard/10 px-3 py-2 text-sm text-ink">
          {instantIds.length > 0
            ? "Demo mode: models marked “Instant” have a ready, pre-generated try-on for this kit. Your own photo still runs a normal try-on."
            : "Demo mode: there’s no pre-generated try-on for this kit yet, so this one runs as a normal try-on."}
        </p>
      )}
      <PersonPicker models={models} person={person} initialTab={initialTab} onChange={onPerson} instantIds={instantIds} />

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 font-display text-lg font-bold uppercase">2 · Your OK</legend>
        <label htmlFor={consentId} className="flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] border-ink/15 bg-card p-3">
          <input
            id={consentId}
            type="checkbox"
            checked={consent}
            onChange={(e) => onConsent(e.target.checked)}
            className="mt-0.5 h-6 w-6 shrink-0 accent-teal"
          />
          <span className="text-sm leading-snug">
            I&apos;m 18 or older, and this photo shows me or an adult who agreed to it. I have the right to use this photo.
          </span>
        </label>
        <p className="flex gap-2 text-xs leading-relaxed text-ink-soft">
          <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden="true" focusable="false">
            <path d="M8 1.5l5 2v4c0 3.2-2.2 5.7-5 7-2.8-1.3-5-3.8-5-7v-4z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          Your photo goes to Clothsy AI only to make this preview. We don&apos;t keep it on our servers; results stay on this device.
        </p>
      </fieldset>

      <div className="sticky bottom-0 -mx-5 -mb-5 flex flex-col gap-3 border-t border-ink/10 bg-paper/95 px-5 pb-5 pt-4 backdrop-blur sm:-mx-6 sm:-mb-6 sm:px-6 sm:pb-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 sm:justify-start">
            <CostPreview budget={budget} instant={instant} />
            {isMock && <MockScenarioSelect value={scenario} onChange={onScenario} />}
          </div>
          <button
            type="button"
            disabled={!ready}
            onClick={() => onCreate(isMock ? scenario : undefined)}
            aria-describedby={hint && !blocked ? `${consentId}-hint` : undefined}
            className={`${btnPrimary} w-full sm:w-auto`}
          >
            Create my try-on
          </button>
        </div>
        {hint && !blocked && (
          <p id={`${consentId}-hint`} className="text-xs text-ink-faint">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}
