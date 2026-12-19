import { edrStore, calculationRunStore, declarationStore, filingOutputStore, auditPackageStore, decisionLogStore, authorizationStore, overrideStore } from "./store.js";

export function getAllEDRs(): readonly Record<string, unknown>[] {
  return edrStore.getAll();
}

export function getEDRById(id: string): Record<string, unknown> | undefined {
  return edrStore.getById(id);
}

export function getAllCalculationRuns(): readonly Record<string, unknown>[] {
  return calculationRunStore.getAll();
}

export function getCalculationRunById(id: string): Record<string, unknown> | undefined {
  return calculationRunStore.getById(id);
}

export function getAllDeclarations(): readonly Record<string, unknown>[] {
  return declarationStore.getAll();
}

export function getDeclarationById(id: string): Record<string, unknown> | undefined {
  return declarationStore.getById(id);
}

export function getAllFilingOutputs(): readonly Record<string, unknown>[] {
  return filingOutputStore.getAll();
}

export function getFilingOutputById(id: string): Record<string, unknown> | undefined {
  return filingOutputStore.getById(id);
}

export function getAllAuditPackages(): readonly Record<string, unknown>[] {
  return auditPackageStore.getAll();
}

export function getAuditPackageById(id: string): Record<string, unknown> | undefined {
  return auditPackageStore.getById(id);
}

export function getAllDecisionLogEntries(): readonly Record<string, unknown>[] {
  return decisionLogStore.getAll();
}

export function getDecisionLogEntriesByEntityRef(entityId: string): readonly Record<string, unknown>[] {
  return decisionLogStore.getAll().filter(entry => entry["entity_reference_id"] === entityId);
}

export function getAllAuthorizationRecords(): readonly Record<string, unknown>[] {
  return authorizationStore.getAll();
}

export function getAuthorizationRecordsByTarget(targetId: string): readonly Record<string, unknown>[] {
  return authorizationStore.getAll().filter(record => record["target_entity_id"] === targetId);
}

export function getAllOverrideJustifications(): readonly Record<string, unknown>[] {
  return overrideStore.getAll();
}

export function getOverrideJustificationsByTarget(targetId: string): readonly Record<string, unknown>[] {
  return overrideStore.getAll().filter(record => record["target_entity_id"] === targetId);
}

export function isSuperseded(store: { getAll(): readonly Record<string, unknown>[] }, recordId: string): boolean {
  return store.getAll().some(record => record["supersedes_record_id"] === recordId);
}

export function getSupersedingRecord(store: { getAll(): readonly Record<string, unknown>[] }, recordId: string): Record<string, unknown> | undefined {
  return store.getAll().find(record => record["supersedes_record_id"] === recordId);
}
