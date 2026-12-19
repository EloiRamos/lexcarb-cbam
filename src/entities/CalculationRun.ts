import type { CR_Id, Timestamp, ArithmeticStep, InputValues, OutputValues } from "../core/types.js";

export class ArithmeticStepRecord implements ArithmeticStep {
  readonly step: number;
  readonly expression: string;
  readonly inputs: InputValues;
  readonly result: string;

  constructor(init: Readonly<{
    step: number;
    expression: string;
    inputs: InputValues;
    result: string;
  }>) {
    this.step = init.step;
    this.expression = init.expression;
    this.inputs = { ...init.inputs };
    this.result = init.result;
  }
}

export class CalculationRun {
  readonly calculation_id: CR_Id;
  readonly emissions_data_record_ids: readonly string[];
  readonly methodology_id: string;
  readonly assumption_ids: readonly string[];
  readonly input_values: InputValues;
  readonly arithmetic_steps: readonly ArithmeticStepRecord[];
  readonly output_values: OutputValues;
  readonly created_at: Timestamp;
  readonly supersedes_record_id: string | null;
  readonly superseded_at: Timestamp | null;

  constructor(init: Readonly<{
    calculation_id: CR_Id;
    emissions_data_record_ids: readonly string[];
    methodology_id: string;
    assumption_ids: readonly string[];
    input_values: InputValues;
    arithmetic_steps: readonly ArithmeticStepRecord[];
    output_values: OutputValues;
    created_at: Timestamp;
    supersedes_record_id: string | null;
    superseded_at: Timestamp | null;
  }>) {
    this.calculation_id = init.calculation_id;
    this.emissions_data_record_ids = [...init.emissions_data_record_ids];
    this.methodology_id = init.methodology_id;
    this.assumption_ids = [...init.assumption_ids];
    this.input_values = { ...init.input_values };
    this.arithmetic_steps = [...init.arithmetic_steps];
    this.output_values = { ...init.output_values };
    this.created_at = init.created_at;
    this.supersedes_record_id = init.supersedes_record_id;
    this.superseded_at = init.superseded_at;
  }
}
