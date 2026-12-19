import type { FilingOutput } from "../entities/FilingOutput.js";
import type { AuditEvidencePackage } from "../entities/AuditEvidencePackage.js";
import type { DecisionLogEntry } from "../entities/DecisionLogEntry.js";
import type { AuthorizationRecord } from "../entities/AuthorizationRecord.js";
import type { OverrideJustificationRecord } from "../entities/OverrideJustificationRecord.js";

export function serializeDecisionLogEntry(
  entry: DecisionLogEntry,
): Record<string, unknown> {
  return {
    action_description: entry.action_description,
    action_type: entry.action_type,
    actor_role: entry.actor_role,
    entity_reference_id: entry.entity_reference_id,
    entity_reference_type: entry.entity_reference_type,
    justification_text: entry.justification_text,
    log_id: entry.log_id,
    timestamp: entry.timestamp,
  };
}

export function serializeAuthorizationRecord(
  record: AuthorizationRecord,
): Record<string, unknown> {
  return {
    action_type: record.action_type,
    actor_role: record.actor_role,
    authorization_id: record.authorization_id,
    target_entity_id: record.target_entity_id,
    target_entity_type: record.target_entity_type,
    timestamp: record.timestamp,
  };
}

export function serializeOverrideJustificationRecord(
  record: OverrideJustificationRecord,
): Record<string, unknown> {
  return {
    actor_role: record.actor_role,
    justification_text: record.justification_text,
    override_id: record.override_id,
    target_entity_id: record.target_entity_id,
    target_entity_type: record.target_entity_type,
    timestamp: record.timestamp,
  };
}

export function serializeFilingOutput(
  fo: FilingOutput,
): Record<string, unknown> {
  return {
    calculation_run_id: fo.calculation_run_id,
    computed_values: fo.computed_values,
    created_at: fo.created_at,
    declaration_id: fo.declaration_id,
    eu_reference_as_of_date: fo.eu_reference_as_of_date,
    eu_reference_dataset_id: fo.eu_reference_dataset_id,
    filing_id: fo.filing_id,
    integrity_hash: fo.integrity_hash,
    reporting_period_end: fo.reporting_period_end,
    reporting_period_start: fo.reporting_period_start,
    superseded_at: fo.superseded_at,
    supersedes_record_id: fo.supersedes_record_id,
  };
}

export function serializeAuditPackage(
  aep: AuditEvidencePackage,
): Record<string, unknown> {
  return {
    assumption_ids: aep.assumption_ids,
    authorization_records: aep.authorization_records.map(
      serializeAuthorizationRecord,
    ),
    calculation_run_id: aep.calculation_run_id,
    created_at: aep.created_at,
    decision_log_entries: aep.decision_log_entries.map(serializeDecisionLogEntry),
    emissions_data_record_ids: aep.emissions_data_record_ids,
    filing_output_id: aep.filing_output_id,
    integrity_hash: aep.integrity_hash,
    methodology_ids: aep.methodology_ids,
    override_justifications: aep.override_justifications.map(
      serializeOverrideJustificationRecord,
    ),
    package_id: aep.package_id,
    ...(aep.supersedes_record_id === undefined ? {} : { supersedes_record_id: aep.supersedes_record_id }),
    ...(aep.superseded_at === undefined ? {} : { superseded_at: aep.superseded_at }),
  };
}
