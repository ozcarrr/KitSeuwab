"use client";

import { useId, useState } from "react";
import { btnDark } from "@/components/tryon/shared";

/**
 * The "buy" step of the demo. There is no checkout, messaging or payment in this
 * hackathon build, so the button says so plainly instead of pretending.
 */
export function ContactSeller({ nickname }: { nickname: string }) {
  const [open, setOpen] = useState(false);
  const noteId = useId();
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        className={`${btnDark} w-full sm:w-auto sm:self-start`}
        aria-expanded={open}
        aria-controls={noteId}
        onClick={() => setOpen((v) => !v)}
      >
        Contact seller (demo)
      </button>
      <div id={noteId} hidden={!open} className="rounded-xl border-[1.5px] border-ink/15 bg-card p-4 text-sm">
        <p className="font-semibold">This is a hackathon demo, so nothing is sent and no payment happens.</p>
        <p className="mt-1 text-ink-soft">
          In a real launch this would open a chat with @{nickname} to agree on the price and shipping. For now, try
          the kit on below and save the look to your locker.
        </p>
      </div>
    </div>
  );
}
