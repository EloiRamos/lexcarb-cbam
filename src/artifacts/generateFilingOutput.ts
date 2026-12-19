import type { FilingOutputInput } from "./types.js";
import { FilingOutput } from "../entities/FilingOutput.js";
import { computeHash } from "./hash.js";

export function generateFilingOutput(
  input: FilingOutputInput,
): FilingOutput {
  const artifact: Record<string, unknown> = {
    filing_id: input.filing_id,
    declaration_id: input.declaration.declaration_id,
    reporting_period_start: input.reporting_period_start,
    reporting_period_end: input.reporting_period_end,
    calculation_run_id: input.declaration.calculation_run_id,
    computed_values: input.declaration.computed_outputs,
    eu_reference_dataset_id: input.eu_reference_dataset_id,
    eu_reference_as_of_date: input.eu_reference_as_of_date,
    created_at: input.created_at,
    supersedes_record_id: input.supersedes_record_id,
    superseded_at: input.superseded_at,
  };

  const integrity_hash = computeHash(artifact, "integrity_hash");

  return new FilingOutput({
    filing_id: input.filing_id,
    declaration_id: input.declaration.declaration_id,
    reporting_period_start: input.reporting_period_start,
    reporting_period_end: input.reporting_period_end,
    calculation_run_id: input.declaration.calculation_run_id,
    computed_values: input.declaration.computed_outputs,
    eu_reference_dataset_id: input.eu_reference_dataset_id,
    eu_reference_as_of_date: input.eu_reference_as_of_date,
    created_at: input.created_at,
    integrity_hash,
    supersedes_record_id: input.supersedes_record_id,
    superseded_at: input.superseded_at,
  });
}
