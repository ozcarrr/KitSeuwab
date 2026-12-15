import { connection } from "next/server";
import { getBudgetStatus, toApiError } from "@/lib/clothsy";

export const maxDuration = 10;

/** Budget status for the UI cost preview ("1 credit"). Never prerendered. */
export async function GET() {
  await connection();
  try {
    return Response.json(await getBudgetStatus(), { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    const { status, body, headers } = toApiError(err);
    return Response.json(body, { status, headers });
  }
}
