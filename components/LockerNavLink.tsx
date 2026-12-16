"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocker } from "@/lib/tryon/locker";

/**
 * Header link to the locker. The count appears after hydration as an absolutely
 * positioned badge, so it never shifts the header. Icon-only on small screens.
 */
export function LockerNavLink() {
  const entries = useLocker();
  const count = entries?.length ?? 0;
  const here = usePathname() === "/locker";

  return (
    <Link
      href="/locker"
      aria-label={count > 0 ? `Locker, ${count} saved ${count === 1 ? "try-on" : "try-ons"}` : "Locker"}
      aria-current={here ? "page" : undefined}
      className={`relative inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-2 hover:bg-ink/5 sm:pl-3 sm:pr-5 ${
        here ? "bg-ink/5" : ""
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true" focusable="false">
        <rect x="5" y="2.75" width="14" height="18.5" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M8.5 6.5h7M8.5 9h7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M15 13.5v2.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className="hidden sm:inline">Locker</span>
      {count > 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-0.5 top-0.5 min-w-[1.15rem] rounded-full bg-teal px-1 text-center font-mono text-[10px] font-semibold leading-[1.15rem] text-paper"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
