import { DEMO_EDR_RECORDS, DEMO_PIPELINE_CONFIG } from "../../demo/demoDataset.js";
import { routeCreateEDR } from "../../orchestration/routeCreateEDR.js";
import { routeCalculate } from "../../orchestration/routeCalculate.js";
import { routeGenerateDeclaration } from "../../orchestration/routeGenerateDeclaration.js";
import { routeGenerateFiling } from "../../orchestration/routeGenerateFiling.js";
import { routeGenerateAuditPackage } from "../../orchestration/routeGenerateAuditPackage.js";
import { DecisionLogEntry } from "../../entities/DecisionLogEntry.js";
import { AuthorizationRecord } from "../../entities/AuthorizationRecord.js";

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value !== null && typeof value === "object") {
    const input = value as Record<string, unknown>;
    const keys = Object.keys(input).sort();
    const out: Record<string, unknown> = {};
    for (const key of keys) {
      out[key] = canonicalize(input[key]);
    }
    return out;
  }
  return value;
}

function stableStringify(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

function getTextField(obj: Record<string, unknown>, key: string): string | null {
  const value = obj[key];
  return typeof value === "string" ? value : null;
}

function buildDecisionLogEntry(params: {
  log_id: string;
  action_type: string;
  action_description: string;
  entity_reference_id: string;
  entity_reference_type: string;
  timestamp: string;
}): DecisionLogEntry {
  return new DecisionLogEntry({
    log_id: params.log_id as any,
    actor_role: "system",
    action_type: params.action_type,
    action_description: params.action_description,
    justification_text: null,
    entity_reference_id: params.entity_reference_id,
    entity_reference_type: params.entity_reference_type,
    timestamp: params.timestamp,
  });
}

export interface AtomicDemoLoadRow {
  readonly id_field_value: string;
  readonly payload_json_text: string;
  readonly created_at_text: string | null;
  readonly supersedes_record_id: string | null;
  readonly superseded_at_text: string | null;
}

export interface AtomicDemoLoadPayload {
  readonly emissions_data_records: readonly AtomicDemoLoadRow[];
  readonly calculation_runs: readonly AtomicDemoLoadRow[];
  readonly declarations: readonly AtomicDemoLoadRow[];
  readonly filing_outputs: readonly AtomicDemoLoadRow[];
  readonly audit_evidence_packages: readonly AtomicDemoLoadRow[];
  readonly decision_log_entries: readonly AtomicDemoLoadRow[];
}

export interface AtomicDemoLoadSummary {
  readonly emissions_data_records: { readonly count: number; readonly ids: readonly string[] };
  readonly calculation_runs: { readonly count: number; readonly ids: readonly string[] };
  readonly declarations: { readonly count: number; readonly ids: readonly string[] };
  readonly filing_outputs: { readonly count: number; readonly ids: readonly string[] };
  readonly audit_evidence_packages: { readonly count: number; readonly ids: readonly string[] };
  readonly decision_log_entries: { readonly count: number; readonly ids: readonly string[] };
}

function withDemoContext(record: Record<string, unknown>, demoContextId: string): Record<string, unknown> {
  return {
    ...record,
    demo_context_id: demoContextId,
  };
}

function buildContextScopedStorageId(entityId: string, demoContextId: string): string {
  return `${demoContextId}::${entityId}`;
}

function toAtomicRow(record: Record<string, unknown>, idField: string, demoContextId: string): AtomicDemoLoadRow {
  const contextualRecord = withDemoContext(record, demoContextId);
  const idValue = record[idField];
  if (typeof idValue !== "string") {
    throw new Error(`Record missing required id field '${idField}'`);
  }

  return {
    id_field_value: buildContextScopedStorageId(idValue, demoContextId),
    payload_json_text: stableStringify(contextualRecord),
    created_at_text: getTextField(contextualRecord, "created_at"),
    supersedes_record_id: getTextField(contextualRecord, "supersedes_record_id"),
    superseded_at_text: getTextField(contextualRecord, "superseded_at"),
  };
}

export function buildDemoAtomicPayload(demoContextId: string): AtomicDemoLoadPayload {
  const edrs = DEMO_EDR_RECORDS.map((entry) => routeCreateEDR({
    record_id: entry.record_id as any,
    importer_id: entry.importer_id,
    supplier_id: entry.supplier_id,
    declared_value: entry.declared_value,
    declared_unit: entry.declared_unit,
    declared_source_type: entry.declared_source_type,
    declared_emission_factor: entry.declared_emission_factor,
    declared_emission_factor_unit: entry.declared_emission_factor_unit,
    declared_emission_factor_source: entry.declared_emission_factor_source,
    declared_result_unit: entry.declared_result_unit,
    declaration_timestamp: entry.declaration_timestamp,
    supersedes_record_id: entry.supersedes_record_id,
    superseded_at: entry.superseded_at,
  }));

  const calculationResult = routeCalculate({
    calculation_id: DEMO_PIPELINE_CONFIG.calculation_id as any,
    records: edrs,
    created_at: DEMO_PIPELINE_CONFIG.calculation_timestamp,
    methodology_id: DEMO_PIPELINE_CONFIG.methodology_id,
    assumption_ids: [...DEMO_PIPELINE_CONFIG.assumption_ids],
  });

  const declaration = routeGenerateDeclaration({
    calculation_run: calculationResult.run,
    declaration_id: DEMO_PIPELINE_CONFIG.declaration_id as any,
    created_at: DEMO_PIPELINE_CONFIG.declaration_timestamp,
    importer_id: DEMO_PIPELINE_CONFIG.importer_id,
    product_category: DEMO_PIPELINE_CONFIG.product_category,
    methodology_summary: DEMO_PIPELINE_CONFIG.methodology_summary,
    assumptions_summary: [...DEMO_PIPELINE_CONFIG.assumptions_summary],
  });

  const filing = routeGenerateFiling({
    declaration,
    filing_id: DEMO_PIPELINE_CONFIG.filing_id as any,
    created_at: DEMO_PIPELINE_CONFIG.filing_timestamp,
    reporting_period_start: DEMO_PIPELINE_CONFIG.reporting_period_start,
    reporting_period_end: DEMO_PIPELINE_CONFIG.reporting_period_end,
    eu_reference_dataset_id: DEMO_PIPELINE_CONFIG.eu_reference_dataset_id,
    eu_reference_as_of_date: DEMO_PIPELINE_CONFIG.eu_reference_as_of_date,
    supersedes_record_id: DEMO_PIPELINE_CONFIG.supersedes_record_id,
    superseded_at: DEMO_PIPELINE_CONFIG.superseded_at,
  });

  const signOffAuthorization = new AuthorizationRecord({
    authorization_id: "AUTH-00000000000000000000000000000001" as any,
    actor_role: "IMPORTER",
    action_type: "sign_off",
    target_entity_id: DEMO_PIPELINE_CONFIG.filing_id,
    target_entity_type: "FilingOutput",
    timestamp: DEMO_PIPELINE_CONFIG.audit_package_timestamp,
  });

  const auditPackage = routeGenerateAuditPackage({
    filing_output: filing,
    calculation_run: calculationResult.run,
    package_id: DEMO_PIPELINE_CONFIG.audit_package_id as any,
    created_at: DEMO_PIPELINE_CONFIG.audit_package_timestamp,
    decision_log_entries: [],
    authorization_records: [signOffAuthorization],
    override_justifications: [],
  });

  const decisionLogEntries: DecisionLogEntry[] = [
    ...edrs.map((edr) => buildDecisionLogEntry({
      log_id: `DLE-edr-${edr.record_id}`,
      action_type: "create_edr",
      action_description: "EDR record created",
      entity_reference_id: edr.record_id,
      entity_reference_type: "EmissionsDataRecord",
      timestamp: edr.declaration_timestamp,
    })),
    buildDecisionLogEntry({
      log_id: `DLE-calc-${calculationResult.run.calculation_id}`,
      action_type: "calculate",
      action_description: "Calculation run completed",
      entity_reference_id: calculationResult.run.calculation_id,
      entity_reference_type: "CalculationRun",
      timestamp: calculationResult.run.created_at,
    }),
    buildDecisionLogEntry({
      log_id: `DLE-decl-${declaration.declaration_id}`,
      action_type: "generate_declaration",
      action_description: "Declaration generated",
      entity_reference_id: declaration.declaration_id,
      entity_reference_type: "CBAMProductDeclaration",
      timestamp: declaration.created_at,
    }),
    buildDecisionLogEntry({
      log_id: `DLE-filing-${filing.filing_id}`,
      action_type: "generate_filing",
      action_description: "Filing output generated",
      entity_reference_id: filing.filing_id,
      entity_reference_type: "FilingOutput",
      timestamp: filing.created_at,
    }),
    buildDecisionLogEntry({
      log_id: `DLE-audit-${auditPackage.package_id}`,
      action_type: "generate_audit_package",
      action_description: "Audit package generated",
      entity_reference_id: auditPackage.package_id,
      entity_reference_type: "AuditEvidencePackage",
      timestamp: auditPackage.created_at,
    }),
  ];

  return {
    emissions_data_records: edrs.map((record) => toAtomicRow(record as unknown as Record<string, unknown>, "record_id", demoContextId)),
    calculation_runs: [toAtomicRow(calculationResult.run as unknown as Record<string, unknown>, "calculation_id", demoContextId)],
    declarations: [toAtomicRow(declaration as unknown as Record<string, unknown>, "declaration_id", demoContextId)],
    filing_outputs: [toAtomicRow(filing as unknown as Record<string, unknown>, "filing_id", demoContextId)],
    audit_evidence_packages: [toAtomicRow(auditPackage as unknown as Record<string, unknown>, "package_id", demoContextId)],
    decision_log_entries: decisionLogEntries.map((record) => toAtomicRow(record as unknown as Record<string, unknown>, "log_id", demoContextId)),
  };
}

function summarizeRows(rows: readonly AtomicDemoLoadRow[]): { readonly count: number; readonly ids: readonly string[] } {
  return {
    count: rows.length,
    ids: rows.map((row) => row.id_field_value),
  };
}

export function summarizeDemoAtomicPayload(payload: AtomicDemoLoadPayload): AtomicDemoLoadSummary {
  return {
    emissions_data_records: summarizeRows(payload.emissions_data_records),
    calculation_runs: summarizeRows(payload.calculation_runs),
    declarations: summarizeRows(payload.declarations),
    filing_outputs: summarizeRows(payload.filing_outputs),
    audit_evidence_packages: summarizeRows(payload.audit_evidence_packages),
    decision_log_entries: summarizeRows(payload.decision_log_entries),
  };
}
