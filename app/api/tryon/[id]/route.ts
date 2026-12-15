import { pollTryOn, toApiError } from "@/lib/clothsy";

export const maxDuration = 10;

/**
 * Poll one try-on. One Clothsy retrieve() per call; the browser loops.
 * - pending → 200 JSON { status: "pending" }
 * - failed  → 200 JSON { status: "failed", message } (credit refunded by Clothsy)
 * - success → 200 image bytes, unchanged, so the embedded XMP AI label survives.
 *   Headers: X-Tryon-Status: success, X-AI-Generated: true, X-AI-Label.
 * - success but too big to relay → 200 JSON { status: "success", resultUrl }
 */
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const result = await pollTryOn(id);
    const noStore = { "Cache-Control": "no-store" };

    switch (result.status) {
      case "pending":
        return Response.json({ status: "pending" }, { headers: noStore });
      case "failed":
        return Response.json({ status: "failed", message: result.message }, { headers: noStore });
      case "success-remote":
        return Response.json({ status: "success", resultUrl: result.resultUrl, aiGenerated: true }, { headers: noStore });
      case "success":
        return new Response(result.bytes as BodyInit, {
          headers: {
            ...noStore,
            "Content-Type": result.contentType,
            "X-Tryon-Status": "success",
            "X-AI-Generated": "true",
            "X-AI-Label": result.aiLabel,
            "X-Content-Type-Options": "nosniff",
          },
        });
    }
  } catch (err) {
    const { status, body, headers } = toApiError(err);
    return Response.json(body, { status, headers });
  }
}
