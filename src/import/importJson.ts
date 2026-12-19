import type { FO_Id, AEP_Id, DLE_Id, AUTH_Id, OVR_Id, Timestamp, OutputValues } from "../core/types.js";
import { FilingOutput } from "../entities/FilingOutput.js";
import { AuditEvidencePackage } from "../entities/AuditEvidencePackage.js";
import { DecisionLogEntry } from "../entities/DecisionLogEntry.js";
import { AuthorizationRecord } from "../entities/AuthorizationRecord.js";
import { OverrideJustificationRecord } from "../entities/OverrideJustificationRecord.js";

export type ImportErrorCode =
  | "JSON_PARSE_ERROR"
  | "MISSING_REQUIRED_FIELD"
  | "INVALID_STRUCTURE"
  | "UNSUPPORTED_ARTIFACT_TYPE";

export interface ImportError {
  readonly code: ImportErrorCode;
  readonly path: string;
  readonly message: string;
}

export type ImportResult<T> =
  | { readonly ok: true; readonly artifact: T }
  | { readonly ok: false; readonly error: ImportError };

export interface CombinedImport {
  readonly filing_output: FilingOutput;
  readonly audit_evidence_package: AuditEvidencePackage;
}

const FO_FIELDS = [
  "calculation_run_id",
  "computed_values",
  "created_at",
  "declaration_id",
  "eu_reference_as_of_date",
  "eu_reference_dataset_id",
  "filing_id",
  "integrity_hash",
  "reporting_period_end",
  "reporting_period_start",
  "superseded_at",
  "supersedes_record_id",
] as const;

const AEP_FIELDS = [
  "assumption_ids",
  "authorization_records",
  "calculation_run_id",
  "created_at",
  "decision_log_entries",
  "emissions_data_record_ids",
  "filing_output_id",
  "integrity_hash",
  "methodology_ids",
  "override_justifications",
  "package_id",
] as const;

const DLE_FIELDS = [
  "action_description",
  "action_type",
  "actor_role",
  "entity_reference_id",
  "entity_reference_type",
  "justification_text",
  "log_id",
  "timestamp",
] as const;

const AUTH_FIELDS = [
  "action_type",
  "actor_role",
  "authorization_id",
  "target_entity_id",
  "target_entity_type",
  "timestamp",
] as const;

const OVR_FIELDS = [
  "actor_role",
  "justification_text",
  "override_id",
  "target_entity_id",
  "target_entity_type",
  "timestamp",
] as const;

type Obj = Record<string, unknown>;

function makeError(code: ImportErrorCode, path: string, message: string): ImportError {
  return { code, path, message };
}

function ok<T>(artifact: T): ImportResult<T> {
  return { ok: true, artifact };
}

function fail<T>(error: ImportError): ImportResult<T> {
  return { ok: false, error };
}

function parseJson(json: string): ImportResult<unknown> {
  try {
    return ok(JSON.parse(json));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return fail(makeError("JSON_PARSE_ERROR", "", `JSON parse error: ${msg}`));
  }
}

function requireObject(value: unknown, path: string): ImportResult<Obj> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    const got = value === null ? "null" : Array.isArray(value) ? "array" : typeof value;
    return fail(makeError("INVALID_STRUCTURE", path, `Expected a JSON object, got ${got}`));
  }
  return ok(value as Obj);
}

function requireField(obj: Obj, field: string, path: string): ImportResult<void> {
  if (!(field in obj)) {
    return fail(makeError("MISSING_REQUIRED_FIELD", path ? `${path}.${field}` : field, `Missing required field: ${field}`));
  }
  return ok(undefined);
}

function requireFields(obj: Obj, fields: readonly string[], basePath: string): ImportResult<void> {
  for (const field of fields) {
    const result = requireField(obj, field, basePath);
    if (!result.ok) return result;
  }
  return ok(undefined);
}

function requireArrayField(
  obj: Obj,
  field: string,
  basePath: string,
): ImportResult<unknown[]> {
  const fieldResult = requireField(obj, field, basePath);
  if (!fieldResult.ok) return fieldResult as ImportResult<unknown[]>;
  const val = obj[field];
  if (!Array.isArray(val)) {
    return fail(makeError("INVALID_STRUCTURE", basePath ? `${basePath}.${field}` : field, `Expected an array, got ${typeof val}`));
  }
  return ok(val);
}

function reconstructDecisionLogEntry(
  raw: unknown,
  index: number,
): ImportResult<DecisionLogEntry> {
  const path = `decision_log_entries[${index}]`;
  const objResult = requireObject(raw, path);
  if (!objResult.ok) return objResult as ImportResult<DecisionLogEntry>;
  const o = objResult.artifact;
  const check = requireFields(o, DLE_FIELDS, path);
  if (!check.ok) return check as ImportResult<DecisionLogEntry>;
  return ok(new DecisionLogEntry({
    log_id: o["log_id"] as DLE_Id,
    actor_role: o["actor_role"] as string,
    action_type: o["action_type"] as string,
    action_description: o["action_description"] as string,
    justification_text: o["justification_text"] as string | null,
    entity_reference_id: o["entity_reference_id"] as string | null,
    entity_reference_type: o["entity_reference_type"] as string | null,
    timestamp: o["timestamp"] as Timestamp,
  }));
}

function reconstructAuthorizationRecord(
  raw: unknown,
  index: number,
): ImportResult<AuthorizationRecord> {
  const path = `authorization_records[${index}]`;
  const objResult = requireObject(raw, path);
  if (!objResult.ok) return objResult as ImportResult<AuthorizationRecord>;
  const o = objResult.artifact;
  const check = requireFields(o, AUTH_FIELDS, path);
  if (!check.ok) return check as ImportResult<AuthorizationRecord>;
  return ok(new AuthorizationRecord({
    authorization_id: o["authorization_id"] as AUTH_Id,
    actor_role: o["actor_role"] as string,
    action_type: o["action_type"] as string,
    target_entity_id: o["target_entity_id"] as string,
    target_entity_type: o["target_entity_type"] as string,
    timestamp: o["timestamp"] as Timestamp,
  }));
}

function reconstructOverrideJustificationRecord(
  raw: unknown,
  index: number,
): ImportResult<OverrideJustificationRecord> {
  const path = `override_justifications[${index}]`;
  const objResult = requireObject(raw, path);
  if (!objResult.ok) return objResult as ImportResult<OverrideJustificationRecord>;
  const o = objResult.artifact;
  const check = requireFields(o, OVR_FIELDS, path);
  if (!check.ok) return check as ImportResult<OverrideJustificationRecord>;
  return ok(new OverrideJustificationRecord({
    override_id: o["override_id"] as OVR_Id,
    actor_role: o["actor_role"] as string,
    justification_text: o["justification_text"] as string,
    target_entity_id: o["target_entity_id"] as string,
    target_entity_type: o["target_entity_type"] as string,
    timestamp: o["timestamp"] as Timestamp,
  }));
}

function reconstructSubEntities(
  obj: Obj,
  basePath: string,
): ImportResult<{
  readonly decisionLogEntries: readonly DecisionLogEntry[];
  readonly authorizationRecords: readonly AuthorizationRecord[];
  readonly overrideJustifications: readonly OverrideJustificationRecord[];
}> {
  const dleArr = requireArrayField(obj, "decision_log_entries", basePath);
  if (!dleArr.ok) return dleArr as ImportResult<never>;
  const decisionLogEntries: DecisionLogEntry[] = [];
  for (let i = 0; i < dleArr.artifact.length; i++) {
    const r = reconstructDecisionLogEntry(dleArr.artifact[i], i);
    if (!r.ok) return r as ImportResult<never>;
    decisionLogEntries.push(r.artifact);
  }

  const authArr = requireArrayField(obj, "authorization_records", basePath);
  if (!authArr.ok) return authArr as ImportResult<never>;
  const authorizationRecords: AuthorizationRecord[] = [];
  for (let i = 0; i < authArr.artifact.length; i++) {
    const r = reconstructAuthorizationRecord(authArr.artifact[i], i);
    if (!r.ok) return r as ImportResult<never>;
    authorizationRecords.push(r.artifact);
  }

  const ovrArr = requireArrayField(obj, "override_justifications", basePath);
  if (!ovrArr.ok) return ovrArr as ImportResult<never>;
  const overrideJustifications: OverrideJustificationRecord[] = [];
  for (let i = 0; i < ovrArr.artifact.length; i++) {
    const r = reconstructOverrideJustificationRecord(ovrArr.artifact[i], i);
    if (!r.ok) return r as ImportResult<never>;
    overrideJustifications.push(r.artifact);
  }

  return ok({ decisionLogEntries, authorizationRecords, overrideJustifications });
}

export function importFilingOutputJson(json: string): ImportResult<FilingOutput> {
  const parsed = parseJson(json);
  if (!parsed.ok) return parsed as ImportResult<FilingOutput>;

  const objResult = requireObject(parsed.artifact, "");
  if (!objResult.ok) return objResult as ImportResult<FilingOutput>;

  const o = objResult.artifact;
  const check = requireFields(o, FO_FIELDS, "");
  if (!check.ok) return check as ImportResult<FilingOutput>;

  return ok(new FilingOutput({
    filing_id: o["filing_id"] as FO_Id,
    declaration_id: o["declaration_id"] as string,
    reporting_period_start: o["reporting_period_start"] as string,
    reporting_period_end: o["reporting_period_end"] as string,
    calculation_run_id: o["calculation_run_id"] as string,
    computed_values: o["computed_values"] as OutputValues,
    eu_reference_dataset_id: o["eu_reference_dataset_id"] as string,
    eu_reference_as_of_date: o["eu_reference_as_of_date"] as string,
    created_at: o["created_at"] as Timestamp,
    integrity_hash: o["integrity_hash"] as string,
    supersedes_record_id: o["supersedes_record_id"] as string | null,
    superseded_at: o["superseded_at"] as Timestamp | null,
  }));
}

export function importAuditEvidencePackageJson(json: string): ImportResult<AuditEvidencePackage> {
  const parsed = parseJson(json);
  if (!parsed.ok) return parsed as ImportResult<AuditEvidencePackage>;

  const objResult = requireObject(parsed.artifact, "");
  if (!objResult.ok) return objResult as ImportResult<AuditEvidencePackage>;

  const o = objResult.artifact;
  const check = requireFields(o, AEP_FIELDS, "");
  if (!check.ok) return check as ImportResult<AuditEvidencePackage>;

  const subs = reconstructSubEntities(o, "");
  if (!subs.ok) return subs as ImportResult<AuditEvidencePackage>;

  return ok(new AuditEvidencePackage({
    package_id: o["package_id"] as AEP_Id,
    filing_output_id: o["filing_output_id"] as string,
    calculation_run_id: o["calculation_run_id"] as string,
    emissions_data_record_ids: o["emissions_data_record_ids"] as readonly string[],
    decision_log_entries: subs.artifact.decisionLogEntries,
    authorization_records: subs.artifact.authorizationRecords,
    override_justifications: subs.artifact.overrideJustifications,
    methodology_ids: o["methodology_ids"] as readonly string[],
    assumption_ids: o["assumption_ids"] as readonly string[],
    created_at: o["created_at"] as Timestamp,
    integrity_hash: o["integrity_hash"] as string,
    ...(Object.hasOwn(o, "supersedes_record_id") ? { supersedes_record_id: o["supersedes_record_id"] as string | null } : {}),
    ...(Object.hasOwn(o, "superseded_at") ? { superseded_at: o["superseded_at"] as Timestamp | null } : {}),
  }));
}

export function importCombinedJson(json: string): ImportResult<CombinedImport> {
  const parsed = parseJson(json);
  if (!parsed.ok) return parsed as ImportResult<CombinedImport>;

  const objResult = requireObject(parsed.artifact, "");
  if (!objResult.ok) return objResult as ImportResult<CombinedImport>;

  const obj = objResult.artifact;

  const foFieldCheck = requireField(obj, "filing_output", "");
  if (!foFieldCheck.ok) return foFieldCheck as ImportResult<CombinedImport>;

  const aepFieldCheck = requireField(obj, "audit_evidence_package", "");
  if (!aepFieldCheck.ok) return aepFieldCheck as ImportResult<CombinedImport>;

  const foObjResult = requireObject(obj["filing_output"], "filing_output");
  if (!foObjResult.ok) return foObjResult as ImportResult<CombinedImport>;

  const foCheck = requireFields(foObjResult.artifact, FO_FIELDS, "filing_output");
  if (!foCheck.ok) return foCheck as ImportResult<CombinedImport>;

  const f = foObjResult.artifact;
  const fo = new FilingOutput({
    filing_id: f["filing_id"] as FO_Id,
    declaration_id: f["declaration_id"] as string,
    reporting_period_start: f["reporting_period_start"] as string,
    reporting_period_end: f["reporting_period_end"] as string,
    calculation_run_id: f["calculation_run_id"] as string,
    computed_values: f["computed_values"] as OutputValues,
    eu_reference_dataset_id: f["eu_reference_dataset_id"] as string,
    eu_reference_as_of_date: f["eu_reference_as_of_date"] as string,
    created_at: f["created_at"] as Timestamp,
    integrity_hash: f["integrity_hash"] as string,
    supersedes_record_id: f["supersedes_record_id"] as string | null,
    superseded_at: f["superseded_at"] as Timestamp | null,
  });

  const aepObjResult = requireObject(obj["audit_evidence_package"], "audit_evidence_package");
  if (!aepObjResult.ok) return aepObjResult as ImportResult<CombinedImport>;

  const aepCheck = requireFields(aepObjResult.artifact, AEP_FIELDS, "audit_evidence_package");
  if (!aepCheck.ok) return aepCheck as ImportResult<CombinedImport>;

  const a = aepObjResult.artifact;
  const subs = reconstructSubEntities(a, "audit_evidence_package");
  if (!subs.ok) return subs as ImportResult<CombinedImport>;

  const aep = new AuditEvidencePackage({
    package_id: a["package_id"] as AEP_Id,
    filing_output_id: a["filing_output_id"] as string,
    calculation_run_id: a["calculation_run_id"] as string,
    emissions_data_record_ids: a["emissions_data_record_ids"] as readonly string[],
    decision_log_entries: subs.artifact.decisionLogEntries,
    authorization_records: subs.artifact.authorizationRecords,
    override_justifications: subs.artifact.overrideJustifications,
    methodology_ids: a["methodology_ids"] as readonly string[],
    assumption_ids: a["assumption_ids"] as readonly string[],
    created_at: a["created_at"] as Timestamp,
    integrity_hash: a["integrity_hash"] as string,
    ...(Object.hasOwn(a, "supersedes_record_id") ? { supersedes_record_id: a["supersedes_record_id"] as string | null } : {}),
    ...(Object.hasOwn(a, "superseded_at") ? { superseded_at: a["superseded_at"] as Timestamp | null } : {}),
  });

  return ok({ filing_output: fo, audit_evidence_package: aep });
}
