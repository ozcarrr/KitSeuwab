"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ClubName } from "@/components/ClubName";
import type { TryOnKit } from "./shared";

/**
 * Native modal <dialog>: full-screen sheet on mobile, centred card from `sm`.
 * The browser traps focus, closes on Esc and restores focus on close.
 */
export function TryOnDialog({
  open,
  kit,
  busy,
  announcement,
  onCancelRequest,
  onClosed,
  children,
}: {
  open: boolean;
  kit: TryOnKit;
  /** While a try-on runs, a backdrop click doesn't close (only Esc, X or Cancel). */
  busy: boolean;
  /** Short text announced to screen readers when the phase changes. */
  announcement: string;
  /** Called before the dialog closes (Esc or X), so polling stops first. */
  onCancelRequest: () => void;
  /** Called after the dialog has closed. */
  onClosed: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    if (!open) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = prev;
    };
  }, [open]);

  function close() {
    onCancelRequest();
    ref.current?.close();
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="tryon-dialog-title"
      onCancel={onCancelRequest}
      onClose={onClosed}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) close();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-paper p-0 text-ink backdrop:bg-ink/60 backdrop:backdrop-blur-sm sm:m-auto sm:h-fit sm:max-h-[min(92dvh,880px)] sm:w-[min(620px,calc(100%-2rem))] sm:rounded-2xl sm:shadow-2xl"
    >
      {open && (
        <div className="flex h-dvh flex-col sm:h-auto sm:max-h-[min(92dvh,880px)]">
          <header className="flex items-center gap-3 border-b border-ink/10 bg-card px-5 py-3 sm:px-6">
            <div className="min-w-0 flex-1">
              <p id="tryon-dialog-title" className="font-display text-sm font-bold uppercase tracking-wider text-teal">
                Virtual try-on
              </p>
              <ClubName listing={kit} />
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close try-on"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink hover:bg-ink/5"
            >
              <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true" focusable="false">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </button>
          </header>
          <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">{children}</div>
          <p className="sr-only" aria-live="polite" aria-atomic="true">
            {announcement}
          </p>
        </div>
      )}
    </dialog>
  );
}
