"use client";

import { useEffect, useState } from "react";
import { getGarmentBlob } from "./store";

export type GarmentPhoto =
  | { status: "loading" }
  | { status: "missing" } // storage cleared, private mode, or never saved
  | { status: "ready"; blob: Blob; url: string };

/**
 * Loads one seller photo from IndexedDB and exposes it as an object URL that is
 * revoked when the id changes or the component unmounts.
 */
export function useGarmentPhoto(photoId: string | undefined): GarmentPhoto {
  const [state, setState] = useState<{ id: string; photo: GarmentPhoto } | null>(null);

  useEffect(() => {
    if (!photoId) return;
    let live = true;
    let url: string | null = null;
    getGarmentBlob(photoId).then((blob) => {
      if (!live) return;
      if (!blob) {
        setState({ id: photoId, photo: { status: "missing" } });
        return;
      }
      url = URL.createObjectURL(blob);
      setState({ id: photoId, photo: { status: "ready", blob, url } });
    });
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [photoId]);

  if (!photoId) return { status: "missing" };
  // A result for an older id is stale (and its URL already revoked): treat as loading.
  return state?.id === photoId ? state.photo : { status: "loading" };
}
