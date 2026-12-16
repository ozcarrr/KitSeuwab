"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { demoResults, syncDemoParam, useDemoMode } from "@/lib/demo/demo";

/**
 * Slim site-wide strip while demo mode (`?demo=1`) is on in this tab. It also copies
 * the URL param into sessionStorage on every route change, so the mode survives
 * navigation. Renders nothing on the server and while demo mode is off.
 */
export function DemoBanner() {
  const pathname = usePathname();
  const demo = useDemoMode();
  const [turnedOff, setTurnedOff] = useState(false);

  useEffect(() => {
    syncDemoParam();
  }, [pathname]);

  return (
    <>
      {demo.on && (
        <div role="region" aria-label="Demo mode" className="border-b border-ink/20 bg-mustard/90">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-1 text-sm text-ink sm:px-6">
            <p className="py-1.5">
              <strong className="font-semibold">Demo mode:</strong>{" "}
              {demoResults.length > 0
                ? "instant pre-generated try-ons with fictional AI models. Live try-ons still work."
                : "no pre-generated try-ons yet, so every try-on runs as usual."}
            </p>
            <button
              type="button"
              onClick={() => {
                demo.set(false);
                setTurnedOff(true);
              }}
              className="inline-flex min-h-11 items-center rounded-full px-3 font-semibold underline underline-offset-4 hover:bg-ink/10"
            >
              Turn off demo mode
            </button>
          </div>
        </div>
      )}
      <p role="status" className="sr-only">
        {turnedOff && !demo.on ? "Demo mode is off." : ""}
      </p>
    </>
  );
}
