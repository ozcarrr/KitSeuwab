"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getListing } from "@/lib/listings";
import { isInLocker, saveToLocker } from "@/lib/tryon/locker";
import type { TryOnResult } from "@/lib/tryon/types";
import { BeforeAfter } from "./BeforeAfter";
import { btnDark, btnPrimary, btnSecondary, type TryOnKit } from "./shared";

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/svg+xml": "svg",
};

type SaveState = "idle" | "saving" | "saved" | "error";

const SAVE_FALLBACK = "We couldn't save it on this device (storage may be full or blocked in private browsing).";

/** Before/after slider, AI label and actions for a finished try-on. */
export function SuccessView({
  result,
  kit,
  personRef,
  onAnother,
  onClose,
}: {
  result: TryOnResult;
  kit: TryOnKit;
  personRef: string;
  onAnother: () => void;
  onClose: () => void;
}) {
  const [save, setSave] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState(SAVE_FALLBACK);
  const hasBytes = result.blob.size > 0;
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The progress view (and its focused Cancel button) just unmounted: keep keyboard focus in the result.
  useEffect(() => headingRef.current?.focus(), []);

  useEffect(() => {
    let live = true;
    isInLocker(result.jobId)
      .then((yes) => {
        if (live && yes) setSave("saved");
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [result.jobId]);

  async function onSave() {
    setSave("saving");
    try {
      await saveToLocker(result, {
        clubNameOriginal: kit.clubNameOriginal,
        languageTag: kit.languageTag,
        personRef,
        clubNameLatin: kit.clubNameLatin,
        year: kit.year,
        kitTitle: kit.garment?.title ?? getListing(kit.id)?.title,
      });
      setSave("saved");
    } catch (e) {
      // locker.ts throws shopper-safe messages.
      setSaveError(e instanceof Error && e.message ? e.message : SAVE_FALLBACK);
      setSave("error");
    }
  }

  const ext = EXT[result.blob.type] ?? "img";
  const note =
    result.mode === "mock"
      ? "Mock result · no credits used"
      : result.mode === "demo"
        ? "Pre-generated with Clothsy AI · no credits used"
        : result.deduped
        ? "Reused your earlier try-on · no credit used"
        : null;

  // From `sm` the comparison sits left of the actions, so image, badge and buttons fit without scrolling.
  return (
    <div className="flex flex-col gap-4 sm:grid sm:grid-cols-[minmax(0,1fr)_13rem] sm:grid-rows-[auto_1fr] sm:gap-x-5">
      <div className="sm:col-start-2 sm:row-start-1">
        <h2 ref={headingRef} tabIndex={-1} className="font-display text-2xl font-bold uppercase outline-none">
          Here&apos;s the look
        </h2>
        <p className="text-sm text-ink-soft">
          Drag the divider to compare. Fit, colour and drape may differ from the real kit.
        </p>
      </div>

      <div className="sm:col-start-1 sm:row-span-2 sm:row-start-1">
        <BeforeAfter
          beforeUrl={result.beforeUrl}
          afterUrl={result.objectUrl}
          afterAlt={`AI-generated try-on preview: the ${kit.year} ${kit.clubNameLatin} kit on the chosen person`}
        />
      </div>

      <div className="flex flex-col gap-4 sm:col-start-2 sm:row-start-2">
      {note && (
        <p className="self-start rounded-xl bg-ink/5 px-3 py-1 font-mono text-xs text-ink-soft">{note}</p>
      )}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
        <button
          type="button"
          className={`${save === "saved" ? `${btnDark} disabled:opacity-100` : btnPrimary} col-span-2 sm:col-span-1`}
          onClick={onSave}
          disabled={!hasBytes || save === "saving" || save === "saved"}
          aria-live="polite"
        >
          {save === "saved" ? "Saved to your locker ✓" : save === "saving" ? "Saving…" : "Save to locker"}
        </button>
        {hasBytes ? (
          <a href={result.objectUrl} download={`kitseuwab-${kit.id}-tryon.${ext}`} className={`${btnSecondary} px-3 text-sm`}>
            Download
          </a>
        ) : (
          <button type="button" className={`${btnSecondary} px-3 text-sm`} disabled>
            Download
          </button>
        )}
        <button type="button" className={`${btnSecondary} whitespace-nowrap px-3 text-sm`} onClick={onAnother}>
          Try another photo
        </button>
        <button type="button" className={`${btnSecondary} col-span-2 sm:col-span-1`} onClick={onClose}>
          Close
        </button>
      </div>

      {save === "saved" && (
        <Link href="/locker" className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-teal underline underline-offset-4 hover:text-teal-deep">
          Open your locker →
        </Link>
      )}

      {save === "error" && (
        <p role="alert" className="text-sm text-stamp">
          {saveError}{hasBytes && " You can still download it."}
        </p>
      )}
      {!hasBytes && (
        <p className="text-xs text-ink-faint">Saving and downloading aren&apos;t available for this result, but you can still view it here.</p>
      )}
      </div>
    </div>
  );
}
