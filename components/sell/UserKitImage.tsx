"use client";

import { KitArt } from "@/components/KitArt";
import type { KitArt as Art } from "@/lib/listings";
import { useGarmentPhoto } from "@/lib/sell/useGarmentPhoto";

/**
 * A seller's photo from IndexedDB, filling its (relative) parent like KitImage.
 * Falls back to the drawn kit while loading or when the photo is gone.
 */
export function UserKitImage({
  photoId,
  art,
  uid,
  alt,
  fit = "contain",
}: {
  photoId: string;
  art: Art;
  uid: string;
  alt: string;
  fit?: "contain" | "cover";
}) {
  const photo = useGarmentPhoto(photoId);
  if (photo.status === "ready") {
    return (
      // A local blob: URL, so next/image optimization doesn't apply.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photo.url}
        alt={alt}
        className={`absolute inset-0 h-full w-full ${fit === "cover" ? "object-cover" : "object-contain p-4"}`}
      />
    );
  }
  return (
    // Small thumbnails (cover) get less padding, or the drawn kit shrinks to a dot.
    <div className={`absolute inset-0 flex items-center justify-center ${fit === "cover" ? "p-1.5" : "p-6"}`}>
      <KitArt
        art={art}
        uid={uid}
        className={`h-full w-full max-w-[85%] drop-shadow-sm ${photo.status === "loading" ? "opacity-40" : ""}`}
      />
    </div>
  );
}
