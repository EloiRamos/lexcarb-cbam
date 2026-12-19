import { calculateLiability } from "../calculation/calculateLiability.js";
import type { CalculationRouteInput, CalculationResult } from "./types.js";

export function routeCalculate(input: CalculationRouteInput): CalculationResult {
  return calculateLiability({
    records: input.records,
    calculation_id: input.calculation_id,
    created_at: input.created_at,
    supersedes_record_id: input.supersedes_record_id ?? null,
    superseded_at: input.superseded_at ?? null,
    methodology_id: input.methodology_id,
    assumption_ids: input.assumption_ids,
  });
}
