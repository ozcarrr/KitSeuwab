"use client";

import { useRef, useState } from "react";
import { ModelArt } from "./ModelArt";
import { PhotoTips } from "./PhotoTips";
import type { ChosenPerson, DemoModelView } from "./shared";

const ACCEPT = ["image/jpeg", "image/png"];

/** Step "who wears it": a demo model grid or the shopper's own photo. */
export function PersonPicker({
  models,
  person,
  initialTab,
  onChange,
  instantIds = [],
}: {
  models: DemoModelView[];
  person: ChosenPerson | null;
  initialTab: "preset" | "file";
  onChange: (p: ChosenPerson | null) => void;
  /** Demo mode: models with a pre-generated result for this kit. */
  instantIds?: string[];
}) {
  const [tab, setTab] = useState<"preset" | "file">(person?.kind ?? initialTab);
  const [fileError, setFileError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function pickFile(file: File | undefined) {
    if (!file) return;
    if (!ACCEPT.includes(file.type)) {
      setFileError("That file isn't a JPEG or PNG photo. Please pick another one.");
      return;
    }
    setFileError(null);
    onChange({ kind: "file", file, previewUrl: URL.createObjectURL(file) });
  }

  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-3 font-display text-lg font-bold uppercase">1 · Who wears it?</legend>

      <div className="grid grid-cols-2 gap-3" role="group" aria-label="Photo source">
        <SourceCard active={tab === "preset"} onClick={() => setTab("preset")} title="Use a demo model" note="Fictional · instant" />
        <SourceCard active={tab === "file"} onClick={() => setTab("file")} title="Upload your photo" note="JPEG or PNG" />
      </div>

      {tab === "preset" ? (
        <ul className="grid grid-cols-3 gap-3">
          {models.map((m, i) => {
            const selected = person?.kind === "preset" && person.modelId === m.id;
            const instant = instantIds.includes(m.id);
            return (
              <li key={m.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  aria-label={`${m.label}${instant ? ", instant pre-generated try-on" : ""}${selected ? " (selected)" : ""}`}
                  onClick={() => onChange({ kind: "preset", modelId: m.id })}
                  className={`group relative block w-full overflow-hidden rounded-xl border-2 bg-paper-deep text-left transition-colors ${
                    selected ? "border-teal ring-2 ring-teal/30" : "border-transparent hover:border-ink/40"
                  }`}
                >
                  <span className="block aspect-[3/5] sm:aspect-[4/5]">
                    {m.hasImage ? (
                      // eslint-disable-next-line @next/next/no-img-element -- small static thumbnail
                      <img src={m.image} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <ModelArt variant={i} className="h-full w-full" />
                    )}
                  </span>
                  <span className="absolute inset-x-0 bottom-0 text-center text-[11px] font-medium leading-tight">
                    {instant && (
                      <span className="block bg-mustard px-1.5 py-0.5 font-bold uppercase tracking-wide text-ink">Instant</span>
                    )}
                    <span className="block bg-ink/85 px-1.5 py-1 text-paper">Fictional · AI-generated</span>
                  </span>
                  {selected && (
                    <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-teal text-paper" aria-hidden="true">
                      <svg viewBox="0 0 16 16" className="h-4 w-4"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex flex-col gap-3">
          {person?.kind === "file" ? (
            <div className="flex items-center gap-4 rounded-xl border-[1.5px] border-ink/15 bg-card p-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- local object URL */}
              <img src={person.previewUrl} alt="Preview of your chosen photo" className="h-28 w-20 shrink-0 rounded-lg bg-paper-deep object-cover" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{person.file.name}</p>
                <p className="text-xs text-ink-faint">{formatSize(person.file.size)} · stays on this device until you press Create</p>
                <button type="button" onClick={() => inputRef.current?.click()} className="mt-2 min-h-11 text-sm font-semibold text-teal underline underline-offset-4">
                  Choose a different photo
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex min-h-28 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-ink/25 bg-card p-4 text-center hover:border-teal"
            >
              <svg viewBox="0 0 24 24" className="h-7 w-7 text-teal" aria-hidden="true" focusable="false">
                <path d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="font-semibold">Choose a photo</span>
              <span className="text-xs text-ink-faint">From your camera roll or files</span>
            </button>
          )}
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png"
            className="sr-only"
            tabIndex={-1}
            aria-label="Upload your photo"
            onChange={(e) => {
              pickFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {fileError && (
            <p role="alert" className="text-sm font-medium text-stamp">
              {fileError}
            </p>
          )}
          <div className="rounded-xl bg-paper-deep/60 p-3">
            <p className="mb-1.5 text-sm font-semibold">For the best result</p>
            <PhotoTips />
          </div>
        </div>
      )}
    </fieldset>
  );
}

function SourceCard({ active, onClick, title, note }: { active: boolean; onClick: () => void; title: string; note: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`flex min-h-16 flex-col items-start justify-center rounded-xl border-2 px-3 py-2 text-left transition-colors ${
        active ? "border-ink bg-ink text-paper" : "border-ink/15 bg-card hover:border-ink/50"
      }`}
    >
      <span className="text-sm font-semibold leading-tight">{title}</span>
      <span className={`text-xs ${active ? "text-paper/70" : "text-ink-faint"}`}>{note}</span>
    </button>
  );
}

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
