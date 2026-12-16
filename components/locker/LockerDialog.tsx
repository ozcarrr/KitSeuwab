"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Native modal <dialog>, opened on mount: full-screen sheet on mobile, centred card from `sm`.
 * The browser traps focus, closes on Esc and returns focus to the button that opened it.
 * The parent unmounts it in `onClosed`.
 */
export function LockerDialog({
  title,
  label,
  onClosed,
  wide = false,
  children,
}: {
  title: ReactNode;
  /** Small kicker above the title, e.g. "Saved try-on". */
  label: string;
  onClosed: () => void;
  wide?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = prev;
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="locker-dialog-title"
      onClose={onClosed}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
      className={`m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-paper p-0 text-ink backdrop:bg-ink/60 backdrop:backdrop-blur-sm sm:m-auto sm:h-fit sm:max-h-[min(94dvh,920px)] sm:rounded-2xl sm:shadow-2xl ${
        wide ? "sm:w-[min(880px,calc(100%-2rem))]" : "sm:w-[min(620px,calc(100%-2rem))]"
      }`}
    >
      <div className="flex h-dvh flex-col sm:h-auto sm:max-h-[min(94dvh,920px)]">
        <header className="flex items-center gap-3 border-b border-ink/10 bg-card px-5 py-3 sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-bold uppercase tracking-wider text-teal">{label}</p>
            <div id="locker-dialog-title">{title}</div>
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Close"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink hover:bg-ink/5"
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true" focusable="false">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">{children}</div>
      </div>
    </dialog>
  );
}
