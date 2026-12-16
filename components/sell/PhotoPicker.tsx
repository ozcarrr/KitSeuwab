"use client";

import { useRef } from "react";
import { MAX_PHOTOS } from "@/lib/sell/types";
import { describedBy, FieldError } from "./fields";

export type PhotoItem =
  | { key: string; name: string; status: "preparing" }
  | { key: string; name: string; status: "ready"; blob: Blob; url: string }
  | { key: string; name: string; status: "error"; error: string };

const smallBtn =
  "inline-flex min-h-11 items-center justify-center rounded-full border-[1.5px] border-ink/25 bg-card px-3 text-sm font-semibold hover:border-ink disabled:opacity-50";

/**
 * Up to MAX_PHOTOS kit photos. Photo 1 is the front shot that the try-on uses.
 * The parent owns the list (and the object URLs); this renders and reports intents.
 */
export function PhotoPicker({
  photos,
  error,
  onAdd,
  onRemove,
  onMakeFront,
  onMove,
}: {
  photos: PhotoItem[];
  error?: string | null;
  onAdd: (files: File[]) => void;
  onRemove: (key: string) => void;
  onMakeFront: (key: string) => void;
  onMove: (key: string, delta: -1 | 1) => void;
}) {
  const full = photos.length >= MAX_PHOTOS;
  const left = MAX_PHOTOS - photos.length;
  const listRef = useRef<HTMLOListElement>(null);

  // The pressed button unmounts or moves, so keyboard focus would fall back to <body>:
  // put it on the first control of the photo now at `index` (or the add-photos input).
  function focusPhoto(index: number) {
    requestAnimationFrame(() => {
      const items = listRef.current?.querySelectorAll(":scope > li");
      const li = items?.length ? items[Math.min(index, items.length - 1)] : null;
      (li?.querySelector("button") ?? document.getElementById("photos"))?.focus();
    });
  }

  return (
    <div className="grid gap-4">
      <div className="rounded-xl bg-paper-deep/50 p-4 text-sm">
        <p className="font-semibold">For a good try-on, the first photo should show:</p>
        <ul className="mt-2 grid gap-1 text-ink-soft sm:grid-cols-2">
          <li>✓ The whole shirt, from the front</li>
          <li>✓ Laid flat, or on a hanger or mannequin</li>
          <li>✓ A plain background and good light</li>
          <li>
            ✓ <strong className="font-semibold text-ink">No people</strong> in the photo
          </li>
        </ul>
        <p className="mt-2 text-ink-soft">Extra photos (back, label, details) are for shoppers only.</p>
      </div>

      {photos.length > 0 && (
        <ol ref={listRef} className="grid gap-3 sm:grid-cols-2" aria-label="Your photos">
          {photos.map((p, i) => (
            <li key={p.key} className="flex gap-3 rounded-xl border-[1.5px] border-ink/15 bg-card p-2.5">
              <div className="relative grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-lg bg-paper-deep/60">
                {p.status === "ready" ? (
                  // Local blob: URL preview; next/image optimization doesn't apply.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.url} alt={`Photo ${i + 1}: ${p.name}`} className="h-full w-full object-contain" />
                ) : p.status === "preparing" ? (
                  <span className="text-xs text-ink-soft">Preparing…</span>
                ) : (
                  <span aria-hidden="true" className="font-display text-2xl text-stamp">
                    !
                  </span>
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <p className="text-sm">
                  {i === 0 ? (
                    <span className="rounded-md bg-teal px-2 py-0.5 text-xs font-semibold text-paper">
                      Front · used for try-on
                    </span>
                  ) : (
                    <span className="font-semibold">Photo {i + 1}</span>
                  )}
                  <span className="mt-1 block truncate text-xs text-ink-faint">{p.name}</span>
                </p>
                {p.status === "error" && (
                  <p className="text-sm font-medium text-stamp" role="alert">
                    {p.error}
                  </p>
                )}
                <div className="mt-auto flex flex-wrap gap-2">
                  {i > 0 && p.status === "ready" && (
                    <button type="button" className={smallBtn} onClick={() => {
                        onMakeFront(p.key);
                        focusPhoto(0);
                      }}>
                      Make front<span className="sr-only"> (photo {i + 1})</span>
                    </button>
                  )}
                  {photos.length > 1 && i < photos.length - 1 && p.status !== "error" && (
                    <button
                      type="button"
                      className={`${smallBtn} w-11 px-0`}
                      onClick={() => onMove(p.key, 1)}
                      aria-label={`Move photo ${i + 1} later`}
                    >
                      <span aria-hidden="true">→</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className={smallBtn}
                    onClick={() => {
                      onRemove(p.key);
                      focusPhoto(i);
                    }}
                  >
                    Remove<span className="sr-only"> photo {i + 1}</span>
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      <div className="grid gap-1.5">
        <label
          className={`inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-dashed border-ink/30 bg-card px-5 py-2.5 font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal sm:w-auto sm:justify-self-start ${full ? "cursor-not-allowed opacity-50" : "hover:border-ink"}`}
        >
          <span aria-hidden="true">+</span>
          {photos.length === 0 ? "Add photos of the kit" : "Add more photos"}
          <input
            id="photos"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={full}
            className="sr-only"
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy("photos", { hint: true, error })}
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = ""; // choosing the same file again still fires change
              if (files.length) onAdd(files);
            }}
          />
        </label>
        <p id="photos-hint" className="text-sm text-ink-soft" aria-live="polite">
          {full
            ? `That's the maximum of ${MAX_PHOTOS} photos.`
            : `JPEG or PNG, 1 to ${MAX_PHOTOS} photos. ${photos.length ? `${left} more allowed.` : "The first one is the front."}`}
        </p>
        <FieldError id="photos" error={error} />
      </div>
    </div>
  );
}
