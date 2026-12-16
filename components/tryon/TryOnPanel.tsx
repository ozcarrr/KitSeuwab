"use client";

import { useEffect, useRef, useState } from "react";
import { demoModelIdsFor, findDemoResult, useDemoMode } from "@/lib/demo/demo";
import type { MockScenario, TryOnPhase } from "@/lib/tryon/types";
import { useTryOn } from "@/lib/tryon/useTryOn";
import { ErrorView } from "./ErrorView";
import { KitThumb } from "./KitThumb";
import { ModelArt } from "./ModelArt";
import { Onboarding, ONBOARDED_KEY } from "./Onboarding";
import { ProgressView } from "./ProgressView";
import { SetupContainer } from "./SetupContainer";
import { btnPrimary, type ChosenPerson, type DemoModelView, type TryOnKit } from "./shared";
import { SuccessView } from "./SuccessView";
import { TryOnDialog } from "./TryOnDialog";

const RUNNING: TryOnPhase[] = ["preparing", "starting", "pending"];

const ANNOUNCE: Record<TryOnPhase, string> = {
  idle: "",
  preparing: "Preparing your photo.",
  starting: "Fitting the kit.",
  pending: "Fitting the kit. This usually takes 20 to 40 seconds.",
  success: "Your try-on is ready.",
  failed: "That try-on didn't finish. No credit was used.",
  error: "The try-on didn't work.",
};

function readOnboarded(): boolean {
  try {
    return localStorage.getItem(ONBOARDED_KEY) === "1";
  } catch {
    return true; // storage blocked: don't nag every time
  }
}

/** "See it on you" panel on the listing page, plus the whole try-on flow in a modal. */
export function TryOnPanel({ kit, models }: { kit: TryOnKit; models: DemoModelView[] }) {
  const tryOn = useTryOn();
  const { phase, result, error, elapsedMs } = tryOn.state;
  const running = RUNNING.includes(phase);

  const [open, setOpen] = useState(false);
  const [onboarded, setOnboarded] = useState(true);
  const [person, setPerson] = useState<ChosenPerson | null>(null);
  const [consent, setConsent] = useState(false);
  const [scenario, setScenario] = useState<MockScenario>("success");
  const [personRef, setPersonRef] = useState("upload");
  const [initialTab, setInitialTab] = useState<"preset" | "file">("preset");
  // Time already waited before "Keep waiting" (the hook restarts elapsedMs on every run).
  const [waitedMs, setWaitedMs] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  // Demo mode (?demo=1): seed kits only; a kit made in this browser has no pre-generated results.
  const demoOn = useDemoMode().on === true;
  const instantIds = demoOn && !kit.garment ? demoModelIdsFor(kit.id) : [];
  const [demoRun, setDemoRun] = useState(false);

  // Free the local preview of an uploaded photo when it's replaced or the page goes away.
  useEffect(() => {
    if (person?.kind !== "file") return;
    const url = person.previewUrl;
    return () => URL.revokeObjectURL(url);
  }, [person]);

  function openDialog() {
    setOnboarded(readOnboarded());
    setOpen(true);
  }

  function finishOnboarding() {
    try {
      localStorage.setItem(ONBOARDED_KEY, "1");
    } catch {}
    setOnboarded(true);
  }

  function choosePerson(p: ChosenPerson | null) {
    // A new uploaded photo needs a fresh consent tick.
    if (p?.kind === "file") setConsent(false);
    setPerson(p);
  }

  function create(mockScenario?: MockScenario) {
    if (!person || !consent) return;
    setPersonRef(person.kind === "preset" ? `preset:${person.modelId}` : "upload");
    setWaitedMs(0);
    const demo =
      person.kind === "preset" && instantIds.includes(person.modelId) ? findDemoResult(kit.id, person.modelId) : undefined;
    setDemoRun(!!demo);
    tryOn.start({
      listingId: kit.id,
      ...(kit.garment ? { garment: kit.garment } : {}),
      ...(demo ? { demo } : {}),
      person: person.kind === "preset" ? { kind: "preset", modelId: person.modelId } : { kind: "file", file: person.file },
      consent: true,
      mockScenario: demo ? undefined : mockScenario,
    });
  }

  function retry() {
    setWaitedMs(error?.code === "TIMEOUT" ? (w) => w + elapsedMs : 0);
    tryOn.retry();
  }

  function stopAndReset() {
    if (running) tryOn.cancel();
    tryOn.reset();
  }

  function chooseAnotherPhoto() {
    tryOn.reset();
    if (person?.kind === "file") {
      setPerson(null);
      setInitialTab("file");
    }
    setConsent(false);
  }

  function onClosed() {
    setOpen(false);
    // Keep a finished result so reopening shows it; anything else starts fresh.
    if (phase !== "success") stopAndReset();
    triggerRef.current?.focus();
  }

  let view;
  if (running) {
    view = demoRun ? (
      <ProgressView demo phase={phase} elapsedMs={elapsedMs} kit={kit} onCancel={stopAndReset} />
    ) : (
      <ProgressView phase={phase} elapsedMs={waitedMs + elapsedMs} kit={kit} onCancel={stopAndReset} />
    );
  } else if (phase === "success" && result) {
    // A demo model whose photo isn't in /public yet: skip the doomed request, show the drawn stand-in.
    const presetId = personRef.startsWith("preset:") ? personRef.slice("preset:".length) : null;
    const noBefore = presetId !== null && models.find((m) => m.id === presetId)?.hasImage === false;
    view = (
      <SuccessView
        result={noBefore ? { ...result, beforeUrl: "" } : result}
        kit={kit}
        personRef={personRef}
        onAnother={chooseAnotherPhoto}
        onClose={() => setOpen(false)}
      />
    );
  } else if (phase === "failed" || phase === "error") {
    view = (
      <ErrorView
        key={`${error?.code}-${tryOn.state.jobId ?? ""}-${error?.retryAfter ?? ""}`}
        failed={phase === "failed"}
        error={error}
        onRetry={retry}
        onChoosePhoto={chooseAnotherPhoto}
        onStartOver={tryOn.reset}
        onClose={() => setOpen(false)}
      />
    );
  } else if (!onboarded) {
    view = <Onboarding onDone={finishOnboarding} />;
  } else {
    view = (
      <SetupContainer
        models={models}
        person={person}
        initialTab={initialTab}
        onPerson={choosePerson}
        consent={consent}
        onConsent={setConsent}
        scenario={scenario}
        onScenario={setScenario}
        onCreate={create}
        demoOn={demoOn && !kit.garment}
        instantIds={instantIds}
      />
    );
  }

  return (
    <section aria-labelledby="tryon-heading" className="overflow-hidden rounded-xl bg-ink text-paper">
      <div className="flex items-center gap-4 p-5">
        <div className="min-w-0 flex-1">
          <h2 id="tryon-heading" className="font-display text-xl font-bold uppercase tracking-wide">
            See it on you
          </h2>
          <p className="mt-1 text-sm text-paper/75">
            Use your own photo or a fictional demo model to see how this kit looks on.
          </p>
        </div>
        <div aria-hidden="true" className="hidden shrink-0 items-end gap-1 min-[380px]:flex">
          <ModelArt className="h-20 w-12 rounded-md" />
          <span className="pb-6 text-mustard">→</span>
          <KitThumb kit={kit} uid={`teaser-${kit.id}`} className="h-14 w-14" />
        </div>
      </div>
      <div className="px-5 pb-5">
        <button ref={triggerRef} type="button" onClick={openDialog} aria-haspopup="dialog" className={`${btnPrimary} w-full`}>
          {phase === "success" ? "See your try-on" : "Try it on"}
        </button>
        <p className="mt-2 text-center text-xs text-paper/70">
          {instantIds.length > 0
            ? "Demo mode · instant pre-generated preview on a fictional model"
            : "AI-generated preview · free for shoppers"}
        </p>
      </div>

      <TryOnDialog
        open={open}
        kit={kit}
        busy={running}
        announcement={demoRun && phase === "preparing" ? "Loading the pre-generated try-on." : ANNOUNCE[phase]}
        onCancelRequest={() => {
          if (running) tryOn.cancel();
        }}
        onClosed={onClosed}
      >
        {view}
      </TryOnDialog>
    </section>
  );
}
