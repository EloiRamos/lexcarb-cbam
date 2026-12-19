import type { AuditPackageInput } from "./types.js";
import { AuditEvidencePackage } from "../entities/AuditEvidencePackage.js";
import { computeHash } from "./hash.js";

export function generateAuditPackage(
  input: AuditPackageInput,
): AuditEvidencePackage {
  const methodology_ids = [input.calculation_run.methodology_id];

  const artifact: Record<string, unknown> = {
    package_id: input.package_id,
    filing_output_id: input.filing_output.filing_id,
    calculation_run_id: input.calculation_run.calculation_id,
    emissions_data_record_ids: input.calculation_run.emissions_data_record_ids,
    decision_log_entries: input.decision_log_entries,
    authorization_records: input.authorization_records,
    override_justifications: input.override_justifications,
    methodology_ids,
    assumption_ids: input.calculation_run.assumption_ids,
    created_at: input.created_at,
    supersedes_record_id: input.supersedes_record_id ?? null,
    superseded_at: input.superseded_at ?? null,
  };

  const integrity_hash = computeHash(artifact, "integrity_hash");

  return new AuditEvidencePackage({
    package_id: input.package_id,
    filing_output_id: input.filing_output.filing_id,
    calculation_run_id: input.calculation_run.calculation_id,
    emissions_data_record_ids: input.calculation_run.emissions_data_record_ids,
    decision_log_entries: input.decision_log_entries,
    authorization_records: input.authorization_records,
    override_justifications: input.override_justifications,
    methodology_ids,
    assumption_ids: input.calculation_run.assumption_ids,
    created_at: input.created_at,
    supersedes_record_id: input.supersedes_record_id ?? null,
    superseded_at: input.superseded_at ?? null,
    integrity_hash,
  });
}
