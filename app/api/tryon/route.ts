import { getDemoModel } from "@/lib/demo-models";
import { getListing } from "@/lib/listings";
import {
  GuardError,
  MOCK_SCENARIOS,
  startTryOn,
  toApiError,
  type ImageInput,
  type MockScenario,
} from "@/lib/clothsy";

export const maxDuration = 10;

/**
 * Start a try-on. multipart/form-data fields:
 * - consent: "true" (required; the browser shows the 18+/own-photo/rights checkbox)
 * - clickId: one id per shopper click, 8–100 chars [A-Za-z0-9_-] (required)
 * - person: JPEG/PNG file, OR personPreset: a demo model id
 * - listingId: a seed listing, OR garment: JPEG/PNG file + garmentTitle
 * - mockScenario: optional, honored only in mock mode
 */
export async function POST(request: Request) {
  try {
    const form = await request.formData().catch(() => {
      throw new GuardError("INVALID_REQUEST", "Expected a multipart form.");
    });

    const person = await readPerson(form);
    const { garment, title } = await readGarment(form);
    const scenario = String(form.get("mockScenario") ?? "");

    const result = await startTryOn({
      person,
      garment,
      title,
      consent: form.get("consent") === "true",
      clickId: String(form.get("clickId") ?? ""),
      mockScenario: (MOCK_SCENARIOS as readonly string[]).includes(scenario) ? (scenario as MockScenario) : undefined,
    });
    return Response.json(result, { status: 202 });
  } catch (err) {
    const { status, body, headers } = toApiError(err);
    return Response.json(body, { status, headers });
  }
}

async function fileBytes(value: FormDataEntryValue | null): Promise<{ bytes: Uint8Array; filename: string } | null> {
  if (!value || typeof value === "string" || value.size === 0) return null;
  return { bytes: new Uint8Array(await value.arrayBuffer()), filename: value.name || "upload" };
}

async function readPerson(form: FormData): Promise<ImageInput> {
  const file = await fileBytes(form.get("person"));
  if (file) return { kind: "bytes", ...file };
  const preset = getDemoModel(String(form.get("personPreset") ?? ""));
  if (preset) return { kind: "static", publicPath: preset.image };
  throw new GuardError("INVALID_REQUEST", "Add a photo or choose a demo model.");
}

async function readGarment(form: FormData): Promise<{ garment: ImageInput; title: string }> {
  const listingId = form.get("listingId");
  if (typeof listingId === "string" && listingId) {
    // Seed garments are resolved on the server: never accept garment URLs from the browser.
    const listing = getListing(listingId);
    if (!listing) throw new GuardError("NOT_FOUND", "That listing no longer exists.", 404);
    return { garment: { kind: "static", publicPath: listing.garmentImage }, title: listing.title };
  }
  const file = await fileBytes(form.get("garment"));
  if (file) {
    // Clothsy caps the title at 120 chars; it only guides placement, so trim rather than reject.
    const raw = String(form.get("garmentTitle") ?? "").replace(/\s+/g, " ").trim();
    return { garment: { kind: "bytes", ...file }, title: (raw || "Vintage football jersey").slice(0, 120) };
  }
  throw new GuardError("INVALID_REQUEST", "Choose a kit to try on.");
}
