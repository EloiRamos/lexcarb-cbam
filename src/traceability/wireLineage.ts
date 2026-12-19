import type {
  CalculationLineage,
  DeclarationLineage,
  FilingLineage,
  AuditPackageLineage,
  GovernanceLineage,
} from "./types.js";

export function wireCalculationLineage(
  edrIds: readonly string[],
  methodologyId: string,
  assumptionIds: readonly string[],
): CalculationLineage {
  return {
    emissions_data_record_ids: edrIds,
    methodology_id: methodologyId,
    assumption_ids: assumptionIds,
  };
}

export function wireDeclarationLineage(
  calculationRunId: string,
  importerId: string,
  productCategory: string,
): DeclarationLineage {
  return {
    calculation_run_id: calculationRunId,
    importer_id: importerId,
    product_category: productCategory,
  };
}

export function wireFilingLineage(
  declarationId: string,
  calculationRunId: string,
): FilingLineage {
  return {
    declaration_id: declarationId,
    calculation_run_id: calculationRunId,
  };
}

export function wireAuditPackageLineage(
  filingOutputId: string,
  calculationRunId: string,
  edrIds: readonly string[],
  methodologyIds: readonly string[],
  assumptionIds: readonly string[],
): AuditPackageLineage {
  return {
    filing_output_id: filingOutputId,
    calculation_run_id: calculationRunId,
    emissions_data_record_ids: edrIds,
    methodology_ids: methodologyIds,
    assumption_ids: assumptionIds,
  };
}

export function wireGovernanceLineage(
  entityReferenceId: string | null,
  entityReferenceType: string | null,
): GovernanceLineage {
  return {
    entity_reference_id: entityReferenceId,
    entity_reference_type: entityReferenceType,
  };
}
