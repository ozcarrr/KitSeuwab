/**
 * Seller kit photos go through the exact same pipeline as the shopper's photo
 * (lib/tryon/prepare-image.ts): orientation applied, EXIF/GPS stripped,
 * ≤1600 px long side, JPEG ≤4 MB, short side ≥400 px. Only the wording differs.
 */
import { prepareImage, type PrepareMessages } from "@/lib/tryon/prepare-image";

const GARMENT_MESSAGES: PrepareMessages = {
  UNSUPPORTED_IMAGE: "That file isn't a photo we can use. Please choose a JPEG or PNG of the kit.",
  IMAGE_TOO_LARGE: "That kit photo is too large. Please choose a smaller JPEG or PNG.",
  PHOTO_TOO_SMALL:
    "That kit photo is too small. Please use one that is at least 400 pixels on its shorter side.",
  PHOTO_UNREADABLE: "We couldn't read that kit photo. Please use a JPEG or PNG.",
  HEIC: "We couldn't read that kit photo (HEIC and some other formats aren't supported here). Please use a JPEG or PNG.",
};

/** Throws TryOnError-shaped objects whose `message` is ready to show next to the photo. */
export function prepareGarmentPhoto(file: File): Promise<Blob> {
  return prepareImage(file, GARMENT_MESSAGES);
}
