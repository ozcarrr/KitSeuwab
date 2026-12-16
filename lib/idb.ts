/**
 * One shared IndexedDB opener for the whole app (browser-only, fail soft).
 * db "kitseuwab" v2:
 *   - "results":  try-on results kept in the shopper's locker (lib/tryon/locker.ts)
 *   - "garments": seller kit photos for listings made in this browser (lib/sell/store.ts)
 * Version history: v1 had only "results"; v2 adds "garments" and keeps "results" as is.
 */
export const DB_NAME = "kitseuwab";
export const DB_VERSION = 2;
export type StoreName = "results" | "garments";
const STORES: StoreName[] = ["results", "garments"];

/** How long we wait for another tab (still on v1) to let go before giving up softly. */
const BLOCKED_WAIT_MS = 3_000;

let dbPromise: Promise<IDBDatabase | null> | null = null;

function watch(db: IDBDatabase): IDBDatabase {
  // Another tab wants a newer version: step aside so it isn't blocked; we reopen on next use.
  db.onversionchange = () => {
    db.close();
    dbPromise = null;
  };
  // The browser closed it under us (storage cleared, disk error): reopen on next use.
  db.onclose = () => {
    dbPromise = null;
  };
  return db;
}

/** Resolves null when IndexedDB is unavailable (SSR, private mode, blocked upgrade). */
export function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  dbPromise ??= new Promise<IDBDatabase | null>((resolve) => {
    let settled = false;
    let blockedTimer: ReturnType<typeof setTimeout> | undefined;
    const settle = (db: IDBDatabase | null) => {
      clearTimeout(blockedTimer);
      if (settled) return;
      settled = true;
      resolve(db);
    };
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        for (const name of STORES) {
          if (!req.result.objectStoreNames.contains(name)) req.result.createObjectStore(name);
        }
      };
      req.onsuccess = () => {
        const db = watch(req.result);
        if (settled) {
          // We gave up while blocked, but the other tab let go later: keep it for the next call.
          dbPromise = Promise.resolve(db);
          return;
        }
        settle(db);
      };
      req.onerror = () => settle(null);
      // An older tab still holds v1 open. Old tabs close on versionchange, so this usually
      // clears in a moment; if it doesn't, fail soft instead of hanging the UI.
      req.onblocked = () => {
        blockedTimer = setTimeout(() => settle(null), BLOCKED_WAIT_MS);
      };
    } catch {
      settle(null);
    }
  }).then((db) => {
    if (!db && dbPromise) dbPromise = null; // let a later call try again
    return db;
  });
  return dbPromise;
}

/**
 * Runs `work` in one transaction on `store` and resolves with the last request's
 * result once the transaction COMMITS (so a quota abort is never reported as success).
 * Several puts in one call are atomic: all of them land or none do.
 */
export async function withStore<T = undefined>(
  store: StoreName,
  mode: IDBTransactionMode,
  work: (s: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T> {
  const db = await openDb();
  if (!db) throw new Error("IndexedDB unavailable");
  return new Promise<T>((resolve, reject) => {
    let req: IDBRequest<T> | void;
    let tx: IDBTransaction;
    try {
      tx = db.transaction(store, mode);
      req = work(tx.objectStore(store));
    } catch (err) {
      // e.g. the connection was closed by a versionchange between open and here.
      dbPromise = null;
      reject(err);
      return;
    }
    tx.oncomplete = () => resolve((req ? req.result : undefined) as T);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
