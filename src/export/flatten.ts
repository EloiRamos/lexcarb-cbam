import type { serializeFilingOutput, serializeAuditPackage } from "./serialize.js";

type SerializedFilingOutput = ReturnType<typeof serializeFilingOutput>;
type SerializedAuditPackage = ReturnType<typeof serializeAuditPackage>;

export function flattenFilingOutput(
  record: SerializedFilingOutput,
): Record<string, string> {
  const flat: Record<string, string> = {};
  const keys = Object.keys(record).sort();
  for (const key of keys) {
    const value = record[key];
    if (
      value !== null &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      const computedKeys = Object.keys(
        value as Record<string, unknown>,
      ).sort();
      for (const ck of computedKeys) {
        flat[`computed_values.${ck}`] = String(
          (value as Record<string, unknown>)[ck] ?? "",
        );
      }
    } else {
      flat[key] = value === null || value === undefined ? "" : String(value);
    }
  }
  return flat;
}

const OBJECT_ARRAY_KEYS = new Set([
  "decision_log_entries",
  "authorization_records",
  "override_justifications",
]);

export function flattenAuditPackage(
  record: SerializedAuditPackage,
): Record<string, string> {
  const flat: Record<string, string> = {};
  const keys = Object.keys(record).sort();
  for (const key of keys) {
    const value = record[key];
    if (Array.isArray(value)) {
      if (OBJECT_ARRAY_KEYS.has(key)) {
        continue;
      }
      flat[key] = value.map((v) => String(v)).join("|");
    } else {
      flat[key] = value === null || value === undefined ? "" : String(value);
    }
  }
  return flat;
}

export function flattenSubEntity(
  record: Record<string, unknown>,
): Record<string, string> {
  const flat: Record<string, string> = {};
  const keys = Object.keys(record).sort();
  for (const key of keys) {
    const value = record[key];
    flat[key] = value === null || value === undefined ? "" : String(value);
  }
  return flat;
}

export function flatRecordToRows(
  flat: Record<string, string>,
  filterPrefix?: string,
  excludePrefix?: string,
): { headers: string[]; rows: string[][] } {
  let keys = Object.keys(flat).sort();
  if (filterPrefix) {
    keys = keys.filter((k) => k.startsWith(filterPrefix));
  }
  if (excludePrefix) {
    keys = keys.filter((k) => !k.startsWith(excludePrefix));
  }
  const row = keys.map((k) => flat[k] ?? "");
  return { headers: keys, rows: [row] };
}

export const DECISION_LOG_ENTRY_HEADERS = [
  "action_description",
  "action_type",
  "actor_role",
  "entity_reference_id",
  "entity_reference_type",
  "justification_text",
  "log_id",
  "package_id",
  "timestamp",
];

export const AUTHORIZATION_RECORD_HEADERS = [
  "action_type",
  "actor_role",
  "authorization_id",
  "package_id",
  "target_entity_id",
  "target_entity_type",
  "timestamp",
];

export function subEntitiesToRows(
  entries: readonly Record<string, unknown>[],
  packageId: unknown,
): { headers: string[]; rows: string[][] } {
  if (entries.length === 0) {
    return { headers: [], rows: [] };
  }
  const flatRows = entries.map((entry) => {
    const flat = flattenSubEntity({ ...entry, package_id: packageId });
    return flat;
  });
  const allKeys = new Set<string>();
  for (const row of flatRows) {
    for (const key of Object.keys(row)) {
      allKeys.add(key);
    }
  }
  const headers = Array.from(allKeys).sort();
  const rows = flatRows.map((flat) =>
    headers.map((h) => flat[h] ?? ""),
  );
  return { headers, rows };
}
