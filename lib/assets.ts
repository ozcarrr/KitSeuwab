import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";

/**
 * Whether a file exists under /public. Lets pages fall back to the drawn kit
 * art until real product shots are added, without a broken-image flash.
 */
export function publicFileExists(publicPath: string): boolean {
  return existsSync(path.join(process.cwd(), "public", publicPath));
}
