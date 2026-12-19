import { describe, it, expect } from "vitest";
import { calculateLiability } from "../../../src/calculation/calculateLiability.js";
import type { CalculationInput } from "../../../src/calculation/types.js";
import { EmissionsDataRecord } from "../../../src/entities/EmissionsDataRecord.js";

function makeEDR(
  recordId: `EDR-${string}`,
  value: number,
  unit: string,
  emissionFactor: number,
  efUnit: string,
  resultUnit: string,
): EmissionsDataRecord {
  return new EmissionsDataRecord({
    record_id: recordId,
    importer_id: "IMP-001",
    supplier_id: "SUP-001",
    declared_value: value,
    declared_unit: unit,
    declared_source_type: "actual",
    declared_emission_factor: emissionFactor,
    declared_emission_factor_unit: efUnit,
    declared_emission_factor_source: "actual",
    declared_result_unit: resultUnit,
    declaration_timestamp: "2025-06-15T09:00:00Z",
    supersedes_record_id: null,
    superseded_at: null,
  });
}

function makeInput(records: EmissionsDataRecord[]): CalculationInput {
  return {
    records,
    calculation_id: "CR-6ba7b810-9dad-11d1-80b4-00c04fd430c8",
    created_at: "2025-06-15T10:00:00Z",
    methodology_id: "METH-7c9e6679-7425-40de-944b-e07fc1f90ae9",
    assumption_ids: ["ASM-550e8400-e29b-41d4-a716-446655440003"],
  };
}

describe("stepRecording", () => {
  it("produces correct step count matching record count", () => {
    const records = [
      makeEDR("EDR-step1", 1000, "kg", 1.85, "kgCO2e/kg", "kgCO2e"),
      makeEDR("EDR-step2", 500, "tonnes", 2.5, "kgCO2e/tonne", "kgCO2e"),
      makeEDR("EDR-step3", 200, "kg", 0.5, "kgCO2e/kg", "kgCO2e"),
    ];
    const input = makeInput(records);
    const result = calculateLiability(input);

    expect(result.steps).toHaveLength(3);
    expect(result.run.arithmetic_steps).toHaveLength(3);
  });

  it("uses correct units from declared fields", () => {
    const records = [
      makeEDR("EDR-unit1", 1000, "kg", 1.85, "kgCO2e/kg", "kgCO2e"),
      makeEDR("EDR-unit2", 500, "tonnes", 2.5, "kgCO2e/tonne", "kgCO2e"),
    ];
    const input = makeInput(records);
    const result = calculateLiability(input);

    expect(result.steps[0].unit).toBe("kgCO2e");
    expect(result.steps[1].unit).toBe("kgCO2e");

    const step0 = result.run.arithmetic_steps[0];
    expect(step0.inputs["activity_data"]).toContain("kg");
    expect(step0.inputs["emission_factor"]).toContain("kgCO2e/kg");
    expect(step0.result).toContain("kgCO2e");

    const step1 = result.run.arithmetic_steps[1];
    expect(step1.inputs["activity_data"]).toContain("tonnes");
    expect(step1.inputs["emission_factor"]).toContain("kgCO2e/tonne");
    expect(step1.result).toContain("kgCO2e");
  });

  it("uses sequential step numbering", () => {
    const records = [
      makeEDR("EDR-seq1", 100, "kg", 1.0, "kgCO2e/kg", "kgCO2e"),
      makeEDR("EDR-seq2", 200, "kg", 2.0, "kgCO2e/kg", "kgCO2e"),
      makeEDR("EDR-seq3", 300, "kg", 3.0, "kgCO2e/kg", "kgCO2e"),
      makeEDR("EDR-seq4", 400, "kg", 4.0, "kgCO2e/kg", "kgCO2e"),
    ];
    const input = makeInput(records);
    const result = calculateLiability(input);

    expect(result.steps[0].step_id).toBe("1");
    expect(result.steps[1].step_id).toBe("2");
    expect(result.steps[2].step_id).toBe("3");
    expect(result.steps[3].step_id).toBe("4");

    expect(result.run.arithmetic_steps[0].step).toBe(1);
    expect(result.run.arithmetic_steps[1].step).toBe(2);
    expect(result.run.arithmetic_steps[2].step).toBe(3);
    expect(result.run.arithmetic_steps[3].step).toBe(4);
  });

  it("uses multiply operation for all steps", () => {
    const records = [
      makeEDR("EDR-op1", 100, "kg", 1.0, "kgCO2e/kg", "kgCO2e"),
      makeEDR("EDR-op2", 200, "kg", 2.0, "kgCO2e/kg", "kgCO2e"),
    ];
    const input = makeInput(records);
    const result = calculateLiability(input);

    for (const step of result.steps) {
      expect(step.operation).toBe("multiply");
    }
  });

  it("executes sequentially (order matches input order)", () => {
    const records = [
      makeEDR("EDR-ord1", 10, "kg", 1.0, "kgCO2e/kg", "kgCO2e"),
      makeEDR("EDR-ord2", 20, "kg", 2.0, "kgCO2e/kg", "kgCO2e"),
      makeEDR("EDR-ord3", 30, "kg", 3.0, "kgCO2e/kg", "kgCO2e"),
    ];
    const input = makeInput(records);
    const result = calculateLiability(input);

    expect(result.steps[0].input_values[0]).toBe(10);
    expect(result.steps[1].input_values[0]).toBe(20);
    expect(result.steps[2].input_values[0]).toBe(30);
  });

  it("formats all numeric values to exactly 4 decimal places in ArithmeticStepRecord", () => {
    const records = [
      makeEDR("EDR-fmt1", 3.3333, "kg", 3.0, "kgCO2e/kg", "kgCO2e"),
    ];
    const input = makeInput(records);
    const result = calculateLiability(input);

    const step = result.run.arithmetic_steps[0];
    const activityParts = step.inputs["activity_data"].split(" ");
    const efParts = step.inputs["emission_factor"].split(" ");
    const resultParts = step.result.split(" ");

    expect(activityParts[0]).toBe("3.3333");
    expect(efParts[0]).toBe("3.0000");
    expect(resultParts[0]).toBe("9.9999");
  });
});
