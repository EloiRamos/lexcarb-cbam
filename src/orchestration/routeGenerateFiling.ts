import { generateFilingOutput } from "../artifacts/generateFilingOutput.js";
import type { FilingRouteInput } from "./types.js";
import type { FilingOutput } from "./types.js";

export function routeGenerateFiling(input: FilingRouteInput): FilingOutput {
  return generateFilingOutput({
    declaration: input.declaration,
    filing_id: input.filing_id,
    created_at: input.created_at,
    reporting_period_start: input.reporting_period_start,
    reporting_period_end: input.reporting_period_end,
    eu_reference_dataset_id: input.eu_reference_dataset_id,
    eu_reference_as_of_date: input.eu_reference_as_of_date,
    supersedes_record_id: input.supersedes_record_id,
    superseded_at: input.superseded_at,
  });
}
