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

function makeInput(records: EmissionsDataRecord[], overrides?: Partial<CalculationInput>): CalculationInput {
  return {
    records,
    calculation_id: "CR-6ba7b810-9dad-11d1-80b4-00c04fd430c8",
    created_at: "2025-06-15T10:00:00Z",
    methodology_id: "METH-7c9e6679-7425-40de-944b-e07fc1f90ae9",
    assumption_ids: ["ASM-550e8400-e29b-41d4-a716-446655440003"],
    ...overrides,
  };
}

describe("outputBinding", () => {
  it("CalculationRun references correct EDR IDs", () => {
    const records = [
      makeEDR("EDR-bind1", 1000, "kg", 1.85, "kgCO2e/kg", "kgCO2e"),
      makeEDR("EDR-bind2", 500, "tonnes", 2.5, "kgCO2e/tonne", "kgCO2e"),
    ];
    const input = makeInput(records);
    const result = calculateLiability(input);

    expect(result.run.emissions_data_record_ids).toEqual(["EDR-bind1", "EDR-bind2"]);
  });

  it("CalculationRun references correct methodology_id", () => {
    const records = [
      makeEDR("EDR-meth", 1000, "kg", 1.85, "kgCO2e/kg", "kgCO2e"),
    ];
    const input = makeInput(records, {
      methodology_id: "METH-custom-methodology-001",
    });
    const result = calculateLiability(input);

    expect(result.run.methodology_id).toBe("METH-custom-methodology-001");
  });

  it("CalculationRun references correct assumption_ids", () => {
    const records = [
      makeEDR("EDR-asm", 1000, "kg", 1.85, "kgCO2e/kg", "kgCO2e"),
    ];
    const input = makeInput(records, {
      assumption_ids: ["ASM-001", "ASM-002", "ASM-003"],
    });
    const result = calculateLiability(input);

    expect(result.run.assumption_ids).toEqual(["ASM-001", "ASM-002", "ASM-003"]);
  });

  it("all reference_ids in steps are correct", () => {
    const records = [
      makeEDR("EDR-ref1", 1000, "kg", 1.85, "kgCO2e/kg", "kgCO2e"),
      makeEDR("EDR-ref2", 500, "tonnes", 2.5, "kgCO2e/tonne", "kgCO2e"),
      makeEDR("EDR-ref3", 200, "kg", 0.5, "kgCO2e/kg", "kgCO2e"),
    ];
    const input = makeInput(records);
    const result = calculateLiability(input);

    expect(result.steps[0].reference_ids).toEqual(["EDR-ref1"]);
    expect(result.steps[1].reference_ids).toEqual(["EDR-ref2"]);
    expect(result.steps[2].reference_ids).toEqual(["EDR-ref3"]);
  });

  it("all fields populated in CalculationRun", () => {
    const records = [
      makeEDR("EDR-pop", 1000, "kg", 1.85, "kgCO2e/kg", "kgCO2e"),
    ];
    const input = makeInput(records);
    const result = calculateLiability(input);
    const run = result.run;

    expect(run.calculation_id).toBe("CR-6ba7b810-9dad-11d1-80b4-00c04fd430c8");
    expect(run.emissions_data_record_ids).toEqual(["EDR-pop"]);
    expect(run.methodology_id).toBe("METH-7c9e6679-7425-40de-944b-e07fc1f90ae9");
    expect(run.assumption_ids).toEqual(["ASM-550e8400-e29b-41d4-a716-446655440003"]);
    expect(run.input_values).toBeDefined();
    expect(run.arithmetic_steps).toBeDefined();
    expect(run.output_values).toBeDefined();
    expect(run.created_at).toBe("2025-06-15T10:00:00Z");
    expect(run.supersedes_record_id).toBeNull();
    expect(run.superseded_at).toBeNull();
  });

  it("no missing units in output_values", () => {
    const records = [
      makeEDR("EDR-nounit1", 1000, "kg", 1.85, "kgCO2e/kg", "kgCO2e"),
      makeEDR("EDR-nounit2", 500, "tonnes", 2.5, "kgCO2e/tonne", "kgCO2e"),
    ];
    const input = makeInput(records);
    const result = calculateLiability(input);

    for (const value of Object.values(result.run.output_values)) {
      const parts = value.split(" ");
      expect(parts.length).toBeGreaterThanOrEqual(2);
      expect(parts[0]).toMatch(/^\d+\.\d{4}$/);
    }
  });

  it("no missing units in input_values", () => {
    const records = [
      makeEDR("EDR-inpunit", 1000, "kg", 1.85, "kgCO2e/kg", "kgCO2e"),
    ];
    const input = makeInput(records);
    const result = calculateLiability(input);

    for (const value of Object.values(result.run.input_values)) {
      const parts = value.split(" ");
      expect(parts.length).toBeGreaterThanOrEqual(2);
      expect(parts[0]).toMatch(/^\d+\.\d{4}$/);
    }
  });

  it("output_values contains one entry per input record", () => {
    const records = [
      makeEDR("EDR-out1", 1000, "kg", 1.85, "kgCO2e/kg", "kgCO2e"),
      makeEDR("EDR-out2", 500, "tonnes", 2.5, "kgCO2e/tonne", "kgCO2e"),
      makeEDR("EDR-out3", 200, "kg", 0.5, "kgCO2e/kg", "kgCO2e"),
    ];
    const input = makeInput(records);
    const result = calculateLiability(input);

    expect(Object.keys(result.run.output_values)).toHaveLength(3);
  });
});
