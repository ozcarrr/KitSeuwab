"use client";

import { useEffect, useRef, useState } from "react";
import { itemTitle, originalFilename } from "@/lib/locker/resolve";
import type { LockerItem } from "@/lib/locker/types";
import { removeFromLocker } from "@/lib/tryon/locker";
import type { DialogMode } from "./ItemDialog";
import { btnDanger, btnSmall, ClubTitle, ListingLine, ResultFrame, WhoWhen } from "./parts";
import { useResultImage } from "./useResultImage";

/** One saved try-on in the locker grid. */
export function LockerCard({
  item,
  selected,
  selectionFull,
  onToggleSelect,
  onOpen,
  onRemoved,
}: {
  item: LockerItem;
  selected: boolean;
  /** 3 others are already picked: this one can't be added. */
  selectionFull: boolean;
  onToggleSelect: (id: string) => void;
  onOpen: (id: string, mode: DialogMode) => void;
  onRemoved: () => void;
}) {
  const image = useResultImage(item.entry.id);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const keepRef = useRef<HTMLButtonElement>(null);
  const removeRef = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef(false);
  // After opening or cancelling the confirm, keep keyboard focus on the matching button.
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (confirming ? keepRef : removeRef).current?.focus();
  }, [confirming]);
  const title = itemTitle(item);
  const ready = image.status === "ready";
  const id = item.entry.id;

  async function remove() {
    setBusy(true);
    await removeFromLocker(id);
    onRemoved();
  }

  return (
    // Phones: image left, details right, actions below. From `sm`: a tall sticker card.
    <li
      className={`sticker grid grid-cols-[8.5rem_minmax(0,1fr)] content-start gap-3 p-3 sm:flex sm:flex-col sm:gap-0 sm:p-0 ${
        selected ? "ring-[3px] ring-teal" : ""
      }`}
    >
      <ResultFrame
        item={item}
        image={image}
        compact
        className="aspect-[3/4] self-start sm:m-3 sm:mb-0 sm:aspect-[4/5] sm:self-stretch"
        onOpen={ready ? () => onOpen(id, "view") : undefined}
      />
      <div className="flex min-w-0 flex-col gap-1 sm:px-4 sm:pt-3">
        <div className="flex flex-col items-start gap-1 sm:flex-row sm:justify-between sm:gap-2">
          <ClubTitle item={item} />
          <label
            className={`chip min-h-11 shrink-0 cursor-pointer select-none has-[:checked]:border-teal has-[:checked]:bg-teal has-[:checked]:text-paper has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50`}
          >
            <input
              type="checkbox"
              className="h-4 w-4 accent-teal"
              checked={selected}
              disabled={!selected && selectionFull}
              onChange={() => onToggleSelect(id)}
              aria-label={`Compare ${title}`}
              aria-describedby={!selected && selectionFull ? "compare-limit" : undefined}
            />
            Compare
          </label>
        </div>
        <ListingLine item={item} />
        <WhoWhen item={item} />
      </div>

      <div className="col-span-2 sm:mt-auto sm:px-4 sm:pb-4 sm:pt-3">
          {confirming ? (
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label={`Confirm removing ${title}`}>
              <p className="w-full text-sm font-medium">Remove this try-on from your locker?</p>
              <button type="button" className={btnDanger} onClick={remove} disabled={busy}>
                Yes, remove
              </button>
              <button
                ref={keepRef}
                type="button"
                className={btnSmall}
                disabled={busy}
                onClick={() => {
                  moveFocus.current = true;
                  setConfirming(false);
                }}
              >
                Keep it
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={btnSmall} onClick={() => onOpen(id, "view")} disabled={!ready}>
                View<span className="sr-only">: {title}</span>
              </button>
              <button type="button" className={btnSmall} onClick={() => onOpen(id, "share")} disabled={!ready}>
                Share card<span className="sr-only">: {title}</span>
              </button>
              {ready ? (
                <a href={image.url} download={originalFilename(item, image.ext)} className={btnSmall}>
                  Download<span className="sr-only"> original: {title}</span>
                  <span className="font-mono text-xs font-normal opacity-70" aria-hidden="true">.{image.ext}</span>
                </a>
              ) : (
                <button type="button" className={btnSmall} disabled>
                  Download
                </button>
              )}
              <button
                ref={removeRef}
                type="button"
                className={btnSmall}
                onClick={() => {
                  moveFocus.current = true;
                  setConfirming(true);
                }}
              >
                Remove<span className="sr-only">: {title}</span>
              </button>
            </div>
          )}
      </div>
    </li>
  );
}
