import { KitArt } from "@/components/KitArt";
import type { TryOnKit } from "./shared";

/**
 * Small picture of the kit inside the try-on UI: the seller's own front photo for
 * listings made in this browser, otherwise the drawn kit (seed listings, unchanged).
 */
export function KitThumb({ kit, uid, className }: { kit: TryOnKit; uid: string; className?: string }) {
  if (kit.imageUrl) {
    // A local blob: URL, so next/image optimization doesn't apply.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={kit.imageUrl} alt="" className={`${className ?? ""} rounded-md bg-card object-contain`} />;
  }
  return <KitArt art={kit.art} uid={uid} className={className} />;
}
