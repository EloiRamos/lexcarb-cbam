import type { CalculationInput, CalculationResult, CalculationStep } from "./types.js";
import { CalculationRun, ArithmeticStepRecord } from "../entities/CalculationRun.js";

const PRECISION = 10000;

function roundHalfUp(value: number): number {
  return Math.round(value * PRECISION) / PRECISION;
}

function formatDecimal(value: number): string {
  return value.toFixed(4);
}

export function calculateLiability(input: CalculationInput): CalculationResult {
  const steps: CalculationStep[] = [];
  const arithmeticSteps: ArithmeticStepRecord[] = [];
  const inputValues: Record<string, string> = {};
  const outputValues: Record<string, string> = {};

  let stepNumber = 0;
  for (const record of input.records) {
    stepNumber += 1;

    const activityData = record.declared_value;
    const emissionFactor = record.declared_emission_factor;
    const rawResult = activityData * emissionFactor;
    const result = roundHalfUp(rawResult);

    const unit = record.declared_result_unit;
    const efUnit = record.declared_emission_factor_unit;
    const declaredUnit = record.declared_unit;

    steps.push({
      step_id: String(stepNumber),
      input_values: [activityData, emissionFactor],
      operation: "multiply",
      output_value: result,
      unit,
      reference_ids: [record.record_id],
    });

    arithmeticSteps.push(new ArithmeticStepRecord({
      step: stepNumber,
      expression: "activity_data × emission_factor",
      inputs: {
        activity_data: `${formatDecimal(activityData)} ${declaredUnit}`,
        emission_factor: `${formatDecimal(emissionFactor)} ${efUnit}`,
      },
      result: `${formatDecimal(result)} ${unit}`,
    }));

    inputValues[`record_${record.record_id}_activity_data`] = `${formatDecimal(activityData)} ${declaredUnit}`;
    inputValues[`record_${record.record_id}_emission_factor`] = `${formatDecimal(emissionFactor)} ${efUnit}`;
    outputValues[`record_${record.record_id}_result`] = `${formatDecimal(result)} ${unit}`;
  }

  const run = new CalculationRun({
    calculation_id: input.calculation_id,
    emissions_data_record_ids: input.records.map(r => r.record_id),
    methodology_id: input.methodology_id,
    assumption_ids: input.assumption_ids,
    input_values: inputValues,
    arithmetic_steps: arithmeticSteps,
    output_values: outputValues,
    created_at: input.created_at,
    supersedes_record_id: input.supersedes_record_id ?? null,
    superseded_at: input.superseded_at ?? null,
  });

  return { run, steps };
}
