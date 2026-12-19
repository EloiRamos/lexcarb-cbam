import type { FilingOutput } from "../entities/FilingOutput.js";
import type { AuditEvidencePackage } from "../entities/AuditEvidencePackage.js";
import { canonicalize } from "./canonicalize.js";
import {
  serializeFilingOutput,
  serializeAuditPackage,
} from "./serialize.js";

export function exportFilingOutputJson(fo: FilingOutput): string {
  return canonicalize(serializeFilingOutput(fo));
}

export function exportAuditPackageJson(aep: AuditEvidencePackage): string {
  return canonicalize(serializeAuditPackage(aep));
}

export function exportCombinedJson(
  fo: FilingOutput,
  aep: AuditEvidencePackage,
): string {
  return canonicalize({
    audit_evidence_package: serializeAuditPackage(aep),
    filing_output: serializeFilingOutput(fo),
  });
}
