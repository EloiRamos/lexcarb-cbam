import type { EmissionsDataRecord } from "../entities/EmissionsDataRecord.js";
import type { CR_Id, Timestamp } from "../core/types.js";
import type { CalculationRun } from "../entities/CalculationRun.js";

export interface CalculationInput {
  readonly records: readonly EmissionsDataRecord[];
  readonly calculation_id: CR_Id;
  readonly created_at: Timestamp;
  readonly methodology_id: string;
  readonly assumption_ids: readonly string[];
  readonly supersedes_record_id?: string | null;
  readonly superseded_at?: Timestamp | null;
}

export interface CalculationStep {
  readonly step_id: string;
  readonly input_values: readonly number[];
  readonly operation: "multiply";
  readonly output_value: number;
  readonly unit: string;
  readonly reference_ids: readonly string[];
}

export interface CalculationResult {
  readonly run: CalculationRun;
  readonly steps: readonly CalculationStep[];
}
