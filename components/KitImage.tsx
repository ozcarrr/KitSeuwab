import Image from "next/image";
import type { Listing } from "@/lib/listings";
import { KitArt } from "./KitArt";

/**
 * The kit's product photo, or its drawn placeholder when the photo hasn't
 * been added yet. `hasImage` is decided on the server (lib/assets.ts).
 */
export function KitImage({
  listing,
  hasImage,
  uid,
  sizes,
  priority,
}: {
  listing: Listing;
  hasImage: boolean;
  uid: string;
  sizes: string;
  priority?: boolean;
}) {
  if (hasImage) {
    return (
      <Image
        src={listing.garmentImage}
        alt={`Front of the ${listing.year} kit`}
        fill
        sizes={sizes}
        priority={priority}
        className="object-contain p-4"
      />
    );
  }
  return (
    <div className="absolute inset-0 flex items-center justify-center p-6">
      <KitArt art={listing.art} uid={uid} className="h-full w-full max-w-[85%] drop-shadow-sm" />
    </div>
  );
}
