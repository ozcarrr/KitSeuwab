/**
 * The shopper's "locker" of saved try-on results, kept on their device only.
 * Metadata: localStorage "kitseuwab.locker.v1" (JSON array, cheap to list).
 * Bytes: IndexedDB db "kitseuwab", store "results", key = id. Blobs are stored
 * unchanged so the embedded XMP AI label survives. The shopper's own photo is
 * never stored: only the generated result, with personRef "upload".
 * Everything fails soft (SSR, private mode, quota); only saveToLocker throws.
 */
import type { LockerEntry, TryOnResult } from "./types";

const META_KEY = "kitseuwab.locker.v1";
const DB_NAME = "kitseuwab";
const STORE = "results";

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  dbPromise ??= new Promise<IDBDatabase | null>((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  }).then((db) => {
    if (!db) dbPromise = null; // let a later call try again
    return db;
  });
  return dbPromise;
}

async function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  if (!db) throw new Error("IndexedDB unavailable");
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = run(tx.objectStore(STORE));
    // Resolve on commit, not on request success, so a quota abort is never reported as saved.
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

function readMeta(): LockerEntry[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(META_KEY) ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((e): e is LockerEntry => typeof e === "object" && e !== null && typeof e.id === "string")
      : [];
  } catch {
    return [];
  }
}

function writeMeta(entries: LockerEntry[]): void {
  localStorage.setItem(META_KEY, JSON.stringify(entries));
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
}

export async function isInLocker(id: string): Promise<boolean> {
  if (typeof window === "undefined") return false;
  return readMeta().some((e) => e.id === id);
}
