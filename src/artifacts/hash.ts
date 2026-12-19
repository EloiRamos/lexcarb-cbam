import { createHash } from "node:crypto";

export function sortKeysDeep(obj: unknown): unknown {
  if (Array.isArray(obj)) {
    return obj.map(sortKeysDeep);
  }
  if (obj !== null && typeof obj === "object") {
    const sorted: Record<string, unknown> = {};
    const keys = Object.keys(obj as Record<string, unknown>).sort();
    for (const key of keys) {
      sorted[key] = sortKeysDeep((obj as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return obj;
}

export function canonicalize(obj: unknown): string {
  return JSON.stringify(sortKeysDeep(obj));
}

export function computeHash(
  artifact: Record<string, unknown>,
  excludeField: string,
): string {
  const { [excludeField]: _, ...rest } = artifact;
  return createHash("sha256").update(canonicalize(rest)).digest("hex");
}
