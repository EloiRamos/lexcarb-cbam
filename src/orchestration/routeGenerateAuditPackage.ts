import { generateAuditPackage } from "../artifacts/generateAuditPackage.js";
import type { AuditPackageRouteInput } from "./types.js";
import type { AuditEvidencePackage } from "./types.js";

export function routeGenerateAuditPackage(input: AuditPackageRouteInput): AuditEvidencePackage {
  return generateAuditPackage({
    filing_output: input.filing_output,
    calculation_run: input.calculation_run,
    package_id: input.package_id,
    created_at: input.created_at,
    supersedes_record_id: input.supersedes_record_id ?? null,
    superseded_at: input.superseded_at ?? null,
    decision_log_entries: input.decision_log_entries,
    authorization_records: input.authorization_records,
    override_justifications: input.override_justifications,
  });
}
