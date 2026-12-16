/**
 * The shopper's "locker" of saved try-on results, kept on their device only.
 * Metadata: localStorage "kitseuwab.locker.v1" (JSON array, cheap to list).
 * Bytes: IndexedDB db "kitseuwab", store "results", key = id (opened via lib/idb.ts). Blobs are stored
 * unchanged so the embedded XMP AI label survives. The shopper's own photo is
 * never stored: only the generated result, with personRef "upload".
 * Everything fails soft (SSR, private mode, quota); only saveToLocker throws.
 * Every change fires LOCKER_CHANGE_EVENT in this tab; other tabs hear the "storage" event.
 */
import { useSyncExternalStore } from "react";
import { openDb, withStore as withSharedStore } from "@/lib/idb";
import type { LockerEntry, TryOnResult } from "./types";

const META_KEY = "kitseuwab.locker.v1";
const STORE = "results";
/** Same-tab change signal ("storage" only fires in other tabs). */
export const LOCKER_CHANGE_EVENT = "kitseuwab:locker-change";

/** Same contract as before the shared opener: resolve on commit, reject on any failure. */
function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return withSharedStore<T>(STORE, mode, run);
}

function readRaw(): string | null {
  try {
    return localStorage.getItem(META_KEY);
  } catch {
    return null;
  }
}

function parseMeta(raw: string | null): LockerEntry[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter(
          (e): e is LockerEntry =>
            typeof e === "object" && e !== null && typeof e.id === "string" && typeof e.listingId === "string",
        )
      : [];
  } catch {
    return [];
  }
}

function readMeta(): LockerEntry[] {
  return parseMeta(readRaw());
}

function notify(): void {
  window.dispatchEvent(new Event(LOCKER_CHANGE_EVENT));
}

function writeMeta(entries: LockerEntry[]): void {
  localStorage.setItem(META_KEY, JSON.stringify(entries)); // throws on quota / blocked storage
  notify();
}

const byNewest = (a: LockerEntry, b: LockerEntry) => b.createdAt.localeCompare(a.createdAt);

export async function saveToLocker(
  result: TryOnResult,
  meta: Omit<LockerEntry, "id" | "mode" | "aiLabel" | "createdAt" | "listingId">,
): Promise<LockerEntry> {
  if (typeof window === "undefined") throw new Error("The locker only works in the browser.");
  if (result.blob.size === 0) throw new Error("This result can't be saved, but you can still view it.");

  const entry: LockerEntry = {
    id: result.jobId,
    listingId: result.listingId,
    clubNameOriginal: meta.clubNameOriginal,
    languageTag: meta.languageTag,
    mode: result.mode,
    aiLabel: result.aiLabel,
    // Only demo-model ids are recorded; anything else is an upload we never keep.
    personRef: meta.personRef.startsWith("preset:") ? meta.personRef : "upload",
    createdAt: new Date().toISOString(),
  };
  // Optional display fields (P5): only kept when well-formed.
  if (typeof meta.clubNameLatin === "string" && meta.clubNameLatin) entry.clubNameLatin = meta.clubNameLatin.slice(0, 120);
  if (typeof meta.year === "number" && Number.isInteger(meta.year)) entry.year = meta.year;
  if (typeof meta.kitTitle === "string" && meta.kitTitle) entry.kitTitle = meta.kitTitle.slice(0, 120);

  try {
    await withStore("readwrite", (store) => store.put(result.blob, entry.id));
  } catch {
    throw new Error("Couldn't save to your locker. Your browser may be in private mode or out of space.");
  }
  try {
    writeMeta([entry, ...readMeta().filter((e) => e.id !== entry.id)]);
  } catch {
    await withStore("readwrite", (store) => store.delete(entry.id)).catch(() => {});
    throw new Error("Couldn't save to your locker. Your browser may be in private mode or out of space.");
  }
  return entry;
}

/** Newest first. */
export async function listLocker(): Promise<LockerEntry[]> {
  if (typeof window === "undefined") return [];
  return readMeta().sort(byNewest);
}

export async function getLockerBlob(id: string): Promise<Blob | null> {
  try {
    const value = await withStore<unknown>("readonly", (store) => store.get(id));
    return value instanceof Blob ? value : null;
  } catch {
    return null;
  }
}

export async function removeFromLocker(id: string): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    writeMeta(readMeta().filter((e) => e.id !== id));
  } catch {
    // Nothing more we can do; the entry stays listed.
  }
  await withStore("readwrite", (store) => store.delete(id)).catch(() => {});
  notify(); // the blob is gone too: views holding it can update
}

/** Removes every saved try-on on this device: all metadata and all result blobs. */
export async function clearLocker(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(META_KEY);
  } catch {
    // Storage blocked: nothing was listed anyway.
  }
  await withStore("readwrite", (store) => store.clear()).catch(() => {});
  notify();
}

/** True when this browser lets us keep both the list (localStorage) and the images (IndexedDB). */
export async function isLockerStorageAvailable(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  try {
    const probe = "kitseuwab.probe";
    localStorage.setItem(probe, "1");
    localStorage.removeItem(probe);
  } catch {
    return false;
  }
  return (await openDb()) !== null;
}

export async function isInLocker(id: string): Promise<boolean> {
  if (typeof window === "undefined") return false;
  return readMeta().some((e) => e.id === id);
}

// ---------------------------------------------------------------------------
// React binding (useSyncExternalStore; the snapshot is cached by raw string so it stays stable)
// ---------------------------------------------------------------------------

function subscribe(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === META_KEY || e.key === null) onChange(); // null: another tab cleared all storage
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(LOCKER_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LOCKER_CHANGE_EVENT, onChange);
  };
}

let lastRaw: string | null | undefined;
let lastEntries: LockerEntry[] = [];
function snapshot(): LockerEntry[] {
  const raw = readRaw();
  if (raw !== lastRaw) {
    lastRaw = raw;
    lastEntries = parseMeta(raw).sort(byNewest);
  }
  return lastEntries;
}
const serverSnapshot = () => null;

/** null until hydrated (server render and hydration), then the saved entries, newest first. */
export function useLocker(): LockerEntry[] | null {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
