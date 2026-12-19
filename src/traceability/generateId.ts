import { createHash } from "node:crypto";
import { canonicalizeForId } from "./canonicalize.js";

export function generateId(prefix: string, input: Record<string, unknown>): string {
  const canonical = canonicalizeForId(input);
  const hex = createHash("sha256").update(canonical).digest("hex");
  return `${prefix}-${hex.slice(0, 32)}`;
}
