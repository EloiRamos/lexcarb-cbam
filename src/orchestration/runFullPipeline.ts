import type { FullPipelineInput, FullPipelineResult } from "./types.js";
import { routeCreateEDR } from "./routeCreateEDR.js";
import { routeCalculate } from "./routeCalculate.js";
import { routeGenerateDeclaration } from "./routeGenerateDeclaration.js";
import { routeGenerateFiling } from "./routeGenerateFiling.js";
import { routeGenerateAuditPackage } from "./routeGenerateAuditPackage.js";
import { routeExport } from "./routeExport.js";

export function runFullPipeline(input: FullPipelineInput): FullPipelineResult {
  const edrs = input.edr_entries.map((entry, index) => {
    const edrId = input.edr_ids[index];
    if (edrId === undefined) {
      throw new Error(`Missing edr_id at index ${index}`);
    }
    return routeCreateEDR({
      record_id: edrId,
      importer_id: entry.importer_id,
      supplier_id: entry.supplier_id,
      declared_value: entry.declared_value,
      declared_unit: entry.declared_unit,
      declared_source_type: entry.declared_source_type,
      declared_emission_factor: entry.declared_emission_factor,
      declared_emission_factor_unit: entry.declared_emission_factor_unit,
      declared_emission_factor_source: entry.declared_emission_factor_source,
      declared_result_unit: entry.declared_result_unit,
      declaration_timestamp: input.edr_timestamp,
      supersedes_record_id: entry.supersedes_record_id,
      superseded_at: null,
    });
  });

  const calculation_result = routeCalculate({
    calculation_id: input.calculation_id,
    records: edrs,
    created_at: input.calculation_timestamp,
    methodology_id: input.methodology_id,
    assumption_ids: input.assumption_ids,
  });

  const declaration = routeGenerateDeclaration({
    calculation_run: calculation_result.run,
    declaration_id: input.declaration_id,
    created_at: input.declaration_timestamp,
    importer_id: input.importer_id,
    product_category: input.product_category,
    methodology_summary: input.methodology_summary,
    assumptions_summary: input.assumptions_summary,
  });

  const filing_output = routeGenerateFiling({
    declaration,
    filing_id: input.filing_id,
    created_at: input.filing_timestamp,
    reporting_period_start: input.reporting_period_start,
    reporting_period_end: input.reporting_period_end,
    eu_reference_dataset_id: input.eu_reference_dataset_id,
    eu_reference_as_of_date: input.eu_reference_as_of_date,
    supersedes_record_id: input.supersedes_record_id,
    superseded_at: input.superseded_at,
  });

  const audit_package = routeGenerateAuditPackage({
    filing_output,
    calculation_run: calculation_result.run,
    package_id: input.audit_package_id,
    created_at: input.audit_package_timestamp,
    decision_log_entries: input.decision_log_entries,
    authorization_records: input.authorization_records,
    override_justifications: input.override_justifications,
  });

  const export_result = routeExport({
    filing_output,
    audit_package,
  });

  return {
    edrs,
    calculation_result,
    declaration,
    filing_output,
    audit_package,
    export_result,
  };
}
