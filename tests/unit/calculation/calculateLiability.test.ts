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

describe("calculateLiability", () => {
  it("produces deterministic output (same input → same output)", () => {
    const records = [
      makeEDR("EDR-aaa1", 1000, "kg", 1.85, "kgCO2e/kg", "kgCO2e"),
    ];
    const input = makeInput(records);

    const result1 = calculateLiability(input);
    const result2 = calculateLiability(input);

    expect(result1).toEqual(result2);
  });

  it("rounds to 4 decimal places (half-up)", () => {
    const records = [
      makeEDR("EDR-round1", 1.00005, "kg", 1.0, "kgCO2e/kg", "kgCO2e"),
      makeEDR("EDR-round2", 1.00004, "kg", 1.0, "kgCO2e/kg", "kgCO2e"),
      makeEDR("EDR-round3", 3.3333, "kg", 3.0, "kgCO2e/kg", "kgCO2e"),
    ];
    const input = makeInput(records);
    const result = calculateLiability(input);

    expect(result.steps[0].output_value).toBe(1.0001);
    expect(result.steps[1].output_value).toBe(1);
    expect(result.steps[2].output_value).toBe(9.9999);
  });

  it("rounds correctly for value exactly at midpoint", () => {
    const records = [
      makeEDR("EDR-mid", 2.55555, "kg", 1.0, "kgCO2e/kg", "kgCO2e"),
    ];
    const input = makeInput(records);
    const result = calculateLiability(input);

    expect(result.steps[0].output_value).toBe(2.5556);
  });

  it("handles multiple records producing separate steps", () => {
    const records = [
      makeEDR("EDR-multi1", 1000, "kg", 1.85, "kgCO2e/kg", "kgCO2e"),
      makeEDR("EDR-multi2", 500, "tonnes", 2.5, "kgCO2e/tonne", "kgCO2e"),
      makeEDR("EDR-multi3", 200, "kg", 0.5, "kgCO2e/kg", "kgCO2e"),
    ];
    const input = makeInput(records);
    const result = calculateLiability(input);

    expect(result.steps).toHaveLength(3);
    expect(result.run.arithmetic_steps).toHaveLength(3);

    expect(result.steps[0].output_value).toBe(1850);
    expect(result.steps[1].output_value).toBe(1250);
    expect(result.steps[2].output_value).toBe(100);
  });

  it("formats all numeric values to 4 decimal places in ArithmeticStepRecord", () => {
    const records = [
      makeEDR("EDR-fmt", 1000, "kg", 1.85, "kgCO2e/kg", "kgCO2e"),
    ];
    const input = makeInput(records);
    const result = calculateLiability(input);

    const step = result.run.arithmetic_steps[0];
    expect(step.inputs["activity_data"]).toBe("1000.0000 kg");
    expect(step.inputs["emission_factor"]).toBe("1.8500 kgCO2e/kg");
    expect(step.result).toBe("1850.0000 kgCO2e");
  });

  it("does not mutate input records", () => {
    const records = [
      makeEDR("EDR-nomut", 1000, "kg", 1.85, "kgCO2e/kg", "kgCO2e"),
    ];
    const input = makeInput(records);
    const originalValue = records[0].declared_value;

    calculateLiability(input);

    expect(records[0].declared_value).toBe(originalValue);
  });
});
