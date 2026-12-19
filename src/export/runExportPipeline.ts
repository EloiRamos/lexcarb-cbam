import type { FilingOutput } from "../entities/FilingOutput.js";
import type { AuditEvidencePackage } from "../entities/AuditEvidencePackage.js";
import {
  exportFilingOutputJson,
  exportAuditPackageJson,
  exportCombinedJson,
} from "./exportJson.js";
import { buildDeterministicZip } from "./exportZip.js";

export interface ExportPipelineInput {
  readonly filing_output: FilingOutput;
  readonly audit_package: AuditEvidencePackage;
}

export interface ExportResult {
  readonly filing_output_json: string;
  readonly audit_package_json: string;
  readonly combined_json: string;
  readonly combined_zip: Uint8Array;
}

export function runExportPipeline(input: ExportPipelineInput): ExportResult {
  const filing_output_json = exportFilingOutputJson(input.filing_output);
  const audit_package_json = exportAuditPackageJson(input.audit_package);
  const combined_json = exportCombinedJson(
    input.filing_output,
    input.audit_package,
  );

  const files = new Map<string, string>();
  files.set("audit_evidence_package.json", audit_package_json);
  files.set("combined.json", combined_json);
  files.set("filing_output.json", filing_output_json);
  const combined_zip = buildDeterministicZip(files);

  return {
    audit_package_json,
    combined_json,
    combined_zip,
    filing_output_json,
  };
}
