"use client";

import { useEffect, useState } from "react";
import { extensionFor } from "@/lib/locker/resolve";
import { getLockerBlob } from "@/lib/tryon/locker";

export type ResultImage =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "ready"; blob: Blob; url: string; ext: string };

/**
 * Loads a saved result from IndexedDB as an object URL (revoked on unmount or id change).
 * "missing" means the list remembers the try-on but the bytes aren't on this device any more.
 */
export function useResultImage(id: string): ResultImage {
  const [state, setState] = useState<{ id: string; image: ResultImage }>({ id, image: { status: "loading" } });

  useEffect(() => {
    let live = true;
    let url: string | null = null;
    getLockerBlob(id).then(async (blob) => {
      if (!live) return;
      if (!blob || blob.size === 0) {
        setState({ id, image: { status: "missing" } });
        return;
      }
      const ext = await extensionFor(blob);
      if (!live) return;
      url = URL.createObjectURL(blob);
      setState({ id, image: { status: "ready", blob, url, ext } });
    });
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  // A stale state from a previous id must never show (its URL is already revoked).
  return state.id === id ? state.image : { status: "loading" };
}
