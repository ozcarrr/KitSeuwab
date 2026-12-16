/**
 * Demo mode (`?demo=1`): instant, pre-generated try-ons for the seed kits on the
 * fictional demo models. Browser-safe. Contract: lib/demo/types.ts.
 *
 * The manifest (data/demo-results.json) lists REAL Clothsy results shipped as
 * static files in /public/demo, byte-for-byte as Clothsy returned them. While it
 * is empty, demo mode only shows an honest banner and every try-on runs as usual.
 */
import { useSyncExternalStore } from "react";
import manifest from "@/data/demo-results.json";
import { DEMO_PARAM, DEMO_SESSION_KEY, type DemoResult } from "./types";

/** Same-tab change signal (sessionStorage has no cross-tab events, and demo mode is per tab anyway). */
export const DEMO_CHANGE_EVENT = "kitseuwab:demo-change";

function isDemoResult(v: unknown): v is DemoResult {
  if (typeof v !== "object" || v === null) return false;
  const r = v as Record<string, unknown>;
  return ["listingId", "modelId", "image", "contentType", "tryOnId", "generatedAt"].every(
    (k) => typeof r[k] === "string" && (r[k] as string).length > 0,
  );
}

/** The manifest, typed. Malformed rows are dropped (scripts/check-demo.mjs reports them at build time). */
export const demoResults: DemoResult[] = (manifest as unknown[]).filter(isDemoResult);

export function findDemoResult(listingId: string, modelId: string): DemoResult | undefined {
  return demoResults.find((r) => r.listingId === listingId && r.modelId === modelId);
}

export function hasDemoResultsFor(listingId: string): boolean {
  return demoResults.some((r) => r.listingId === listingId);
}

/** Model ids with a ready, pre-generated result for this kit. */
export function demoModelIdsFor(listingId: string): string[] {
  return demoResults.filter((r) => r.listingId === listingId).map((r) => r.modelId);
}

// ---------------------------------------------------------------------------
// On/off state: `?demo=1` / `?demo=0` in the URL wins, then sessionStorage (per tab).
// ---------------------------------------------------------------------------

function paramValue(): "1" | "0" | null {
  try {
    const v = new URLSearchParams(window.location.search).get(DEMO_PARAM);
    return v === "1" || v === "0" ? v : null;
  } catch {
    return null;
  }
}

function readStored(): boolean {
  try {
    return sessionStorage.getItem(DEMO_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function writeStored(on: boolean): void {
  try {
    if (on) sessionStorage.setItem(DEMO_SESSION_KEY, "1");
    else sessionStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    // Storage blocked: demo mode then lasts only while ?demo=1 is in the URL.
  }
}

function snapshot(): boolean {
  const p = paramValue();
  return p === null ? readStored() : p === "1";
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(DEMO_CHANGE_EVENT, onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener(DEMO_CHANGE_EVENT, onChange);
    window.removeEventListener("popstate", onChange);
  };
}

/**
 * Copies `?demo=` from the URL into sessionStorage, so demo mode survives
 * navigation inside the tab. Called by the site-wide banner on every route change.
 */
export function syncDemoParam(): void {
  const p = paramValue();
  if (p === null) return;
  if (readStored() !== (p === "1")) {
    writeStored(p === "1");
    window.dispatchEvent(new Event(DEMO_CHANGE_EVENT));
  }
}

function setDemoMode(on: boolean): void {
  writeStored(on);
  // Drop the URL param so it can't contradict the new choice (e.g. after "Turn off" on a ?demo=1 link).
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has(DEMO_PARAM)) {
      url.searchParams.delete(DEMO_PARAM);
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    }
  } catch {}
  window.dispatchEvent(new Event(DEMO_CHANGE_EVENT));
}

const serverSnapshot = () => null;

/** `on` is null until hydrated (server render and hydration), then the current choice. */
export function useDemoMode(): { on: boolean | null; set(on: boolean): void } {
  const on = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  return { on, set: setDemoMode };
}

/** True when the bytes carry the IPTC "AI-generated composite" marker (Clothsy's XMP AI label). */
export async function hasAiXmpMarker(blob: Blob): Promise<boolean> {
  try {
    // Results are at most a few MB, and a PNG may carry its XMP after the image data: scan it all.
    return new TextDecoder("latin1").decode(await blob.arrayBuffer()).includes("compositeWithTrainedAlgorithmicMedia");
  } catch {
    return false;
  }
}
