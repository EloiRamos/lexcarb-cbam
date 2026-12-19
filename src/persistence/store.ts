import { JsonFileStore } from "./JsonFileStore.js";
import type { AppendOnlyStore } from "./types.js";

export const edrStore = new JsonFileStore<Record<string, unknown>>("emissions_data_records", "record_id");
export const calculationRunStore = new JsonFileStore<Record<string, unknown>>("calculation_runs", "calculation_id");
export const declarationStore = new JsonFileStore<Record<string, unknown>>("declarations", "declaration_id");
export const filingOutputStore = new JsonFileStore<Record<string, unknown>>("filing_outputs", "filing_id");
export const auditPackageStore = new JsonFileStore<Record<string, unknown>>("audit_evidence_packages", "package_id");
export const decisionLogStore = new JsonFileStore<Record<string, unknown>>("decision_log_entries", "log_id");
export const authorizationStore = new JsonFileStore<Record<string, unknown>>("authorization_records", "authorization_id");
export const overrideStore = new JsonFileStore<Record<string, unknown>>("override_justification_records", "override_id");

let testCounter = 0;
export function createInMemoryStore<T>(idField: string): AppendOnlyStore<T> {
  testCounter += 1;
  return new JsonFileStore<T>(`test_${testCounter}`, idField);
}
