"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { resolveLockerItem } from "@/lib/locker/resolve";
import { COMPARE_MAX, COMPARE_MIN, COMPARE_PARAM, type LockerItem } from "@/lib/locker/types";
import { useUserListings } from "@/lib/sell/store";
import { clearLocker, isLockerStorageAvailable, useLocker } from "@/lib/tryon/locker";
import { CompareView } from "./CompareView";
import { ItemDialog, type DialogMode } from "./ItemDialog";
import { LockerCard } from "./LockerCard";
import { btnDanger, btnSmall } from "./parts";

const btnPrimarySm =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-mustard px-5 font-semibold text-ink hover:bg-[#cf961c] disabled:cursor-not-allowed disabled:opacity-50";

/** Saved try-ons on this device: grid, large view, share card and compare (?compare=…). */
export function LockerApp() {
  const entries = useLocker();
  const userListings = useUserListings();
  const params = useSearchParams();
  const [storageOk, setStorageOk] = useState<boolean | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [justCleared, setJustCleared] = useState(false);

  useEffect(() => {
    let live = true;
    isLockerStorageAvailable().then((ok) => live && setStorageOk(ok));
    return () => {
      live = false;
    };
  }, []);

  // Stable objects, so open dialogs don't redo their work on unrelated re-renders.
  const items = useMemo(
    () => (entries ?? []).map((e) => resolveLockerItem(e, userListings ?? [])),
    [entries, userListings],
  );

  if (entries === null || userListings === null) return <LockerSkeleton />;
  if (storageOk === false && entries.length === 0) return <StorageUnavailable />;

  const compareRaw = params.get(COMPARE_PARAM);
  if (compareRaw !== null) {
    const ids = [...new Set(compareRaw.split(",").map((s) => s.trim()).filter(Boolean))].slice(0, COMPARE_MAX);
    const found = ids.map((id) => items.find((i) => i.entry.id === id)).filter((i): i is LockerItem => !!i);
    return <CompareView items={found} missingCount={ids.length - found.length} />;
  }

  if (entries.length === 0) return <EmptyLocker focusHeading={justCleared} />;

  // Drop picks that were removed (here or in another tab).
  const picks = selected.filter((id) => items.some((i) => i.entry.id === id));
  return <LockerGrid items={items} picks={picks} setPicks={setSelected} onCleared={() => setJustCleared(true)} />;
}

function LockerGrid({
  items,
  picks,
  setPicks,
  onCleared,
}: {
  items: LockerItem[];
  picks: string[];
  setPicks: (ids: string[]) => void;
  onCleared: () => void;
}) {
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [dialog, setDialog] = useState<{ id: string; mode: DialogMode } | null>(null);
  const [status, setStatus] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const keepAllRef = useRef<HTMLButtonElement>(null);
  const clearRef = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef(false);
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (confirmClear ? keepAllRef : clearRef).current?.focus();
  }, [confirmClear]);
  const full = picks.length >= COMPARE_MAX;
  const dialogItem = dialog && items.find((i) => i.entry.id === dialog.id);

  function toggle(id: string) {
    setPicks(picks.includes(id) ? picks.filter((p) => p !== id) : full ? picks : [...picks, id]);
  }

  async function clearAll() {
    setClearing(true);
    onCleared();
    setPicks([]);
    await clearLocker(); // normally the grid unmounts here and the empty state takes focus
    setClearing(false);
    setConfirmClear(false);
  }

  return (
    <section aria-labelledby="locker-grid-title" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2
          id="locker-grid-title"
          ref={headingRef}
          tabIndex={-1}
          className="font-display text-2xl font-bold uppercase outline-none"
        >
          {items.length} saved {items.length === 1 ? "try-on" : "try-ons"}
        </h2>
        <p id="compare-limit" className="text-sm text-ink-soft">
          Tick 2 or 3 to compare them side by side.
        </p>
      </div>
      <p role="status" className="sr-only">
        {status}
      </p>

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <LockerCard
            key={item.entry.id}
            item={item}
            selected={picks.includes(item.entry.id)}
            selectionFull={full}
            onToggleSelect={toggle}
            onOpen={(id, mode) => setDialog({ id, mode })}
            onRemoved={() => {
              setStatus("Try-on removed.");
              // The last one: the grid gives way to the empty state, which takes focus instead.
              if (items.length === 1) onCleared();
              else headingRef.current?.focus();
            }}
          />
        ))}
      </ul>

      {picks.length > 0 && (
        <div className="sticky bottom-3 z-20 mx-auto flex w-full max-w-xl flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-ink bg-card px-4 py-2 shadow-[var(--shadow-sticker)]">
          <p className="text-sm font-semibold" aria-live="polite">
            {picks.length} of {COMPARE_MAX} picked
            {picks.length < COMPARE_MIN && <span className="font-normal text-ink-soft"> · pick one more</span>}
            {full && <span className="font-normal text-ink-soft"> · that&apos;s the most you can compare</span>}
          </p>
          <div className="flex gap-2">
            <button type="button" className={btnSmall} onClick={() => setPicks([])}>
              Clear<span className="sr-only"> picks</span>
            </button>
            <button
              type="button"
              className={btnPrimarySm}
              disabled={picks.length < COMPARE_MIN}
              onClick={() => router.push(`/locker?${COMPARE_PARAM}=${picks.map(encodeURIComponent).join(",")}`)}
            >
              Compare
            </button>
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 border-t-2 border-dashed border-ink/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-soft">Done with these? Clearing removes every saved try-on from this device.</p>
        {confirmClear ? (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Confirm clearing the locker">
            <p className="w-full text-sm font-medium sm:w-auto">
              Remove all {items.length} {items.length === 1 ? "try-on" : "try-ons"}?
            </p>
            <button type="button" className={btnDanger} onClick={clearAll} disabled={clearing}>
              Yes, clear locker
            </button>
            <button
              ref={keepAllRef}
              type="button"
              className={btnSmall}
              disabled={clearing}
              onClick={() => {
                moveFocus.current = true;
                setConfirmClear(false);
              }}
            >
              Keep them
            </button>
          </div>
        ) : (
          <button
            ref={clearRef}
            type="button"
            className={btnSmall}
            onClick={() => {
              moveFocus.current = true;
              setConfirmClear(true);
            }}
          >
            Clear locker
          </button>
        )}
      </div>

      {dialog && dialogItem && (
        <ItemDialog key={dialog.id} item={dialogItem} initialMode={dialog.mode} onClosed={() => setDialog(null)} />
      )}
    </section>
  );
}

export function LockerSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <div className="h-8 w-48 rounded bg-ink/10" />
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <li key={i} className="sticker flex flex-col gap-3 p-3">
            <div className="aspect-[4/5] animate-pulse rounded-lg bg-paper-deep/70" />
            <div className="h-5 w-2/3 rounded bg-ink/10" />
            <div className="h-4 w-1/3 rounded bg-ink/10" />
          </li>
        ))}
      </ul>
      <p className="sr-only">Loading your locker…</p>
    </div>
  );
}

function EmptyLocker({ focusHeading }: { focusHeading: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusHeading) ref.current?.focus();
  }, [focusHeading]);
  return (
    <div className="sticker flex flex-col items-center gap-3 px-6 py-12 text-center">
      <div className="flex gap-2" aria-hidden="true">
        {[-4, 2, -1].map((r, i) => (
          <div
            key={i}
            style={{ transform: `rotate(${r}deg)` }}
            className="grid h-20 w-16 place-items-center rounded-lg border-2 border-dashed border-ink/25 font-display text-xl text-ink/30"
          >
            +
          </div>
        ))}
      </div>
      <h2 ref={ref} tabIndex={-1} className="font-display text-2xl font-bold uppercase tracking-wide outline-none">
        Your locker is empty
      </h2>
      <p className="max-w-md text-sm text-ink-soft">
        Open any kit, choose <strong>Try it on</strong>, then <strong>Save to locker</strong>. Your saved try-ons
        land here, ready to compare and share.
      </p>
      <Link href="/" className={btnPrimarySm}>
        Browse the catalog
      </Link>
    </div>
  );
}

function StorageUnavailable() {
  return (
    <div className="sticker flex flex-col items-center gap-3 px-6 py-12 text-center" role="status">
      <h2 className="font-display text-2xl font-bold uppercase tracking-wide">The locker can&apos;t open here</h2>
      <p className="max-w-md text-sm text-ink-soft">
        This browser isn&apos;t letting us keep anything on this device. That often happens in private browsing or
        when site data is blocked. Try a normal window to save try-ons.
      </p>
      <Link href="/" className={btnPrimarySm}>
        Back to the catalog
      </Link>
    </div>
  );
}
