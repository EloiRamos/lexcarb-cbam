import { describe, it, expect } from "vitest";
import { CalculationRun, ArithmeticStepRecord } from "../../src/entities/CalculationRun";

describe("ArithmeticStepRecord", () => {
  const testStep = {
    step: 1,
    expression: "activity_data × emission_factor",
    inputs: { activity_data: "1000 kg", emission_factor: "2.5 kgCO2e/kg" },
    result: "2500 kgCO2e",
  };

  it("instantiates with all fields", () => {
    const step = new ArithmeticStepRecord(testStep);

    expect(step.step).toBe(1);
    expect(step.expression).toBe("activity_data × emission_factor");
    expect(step.result).toBe("2500 kgCO2e");
    expect(step.inputs["activity_data"]).toBe("1000 kg");
    expect(step.inputs["emission_factor"]).toBe("2.5 kgCO2e/kg");
  });

  it("has readonly fields", () => {
    const step = new ArithmeticStepRecord(testStep);
    expect(step.step).toBeDefined();
    expect(step.expression).toBeDefined();
    expect(step.inputs).toBeDefined();
    expect(step.result).toBeDefined();
  });
});

describe("CalculationRun", () => {
  const step = new ArithmeticStepRecord({
    step: 1,
    expression: "activity_data × emission_factor",
    inputs: { activity_data: "1000 kg", emission_factor: "2.5 kgCO2e/kg" },
    result: "2500 kgCO2e",
  });

  const testData = {
    calculation_id: "CR-6ba7b810-9dad-11d1-80b4-00c04fd430c8" as const,
    emissions_data_record_ids: ["EDR-001", "EDR-002"] as const,
    methodology_id: "METH-001",
    assumption_ids: ["ASM-001"] as const,
    input_values: { activity_data: "1000 kg", emission_factor: "2.5 kgCO2e/kg" },
    arithmetic_steps: [step] as const,
    output_values: { total_emissions: "2500 kgCO2e" },
    created_at: "2025-06-15T10:00:00Z",
    supersedes_record_id: null,
    superseded_at: null,
  };

  it("instantiates with all fields", () => {
    const run = new CalculationRun(testData);

    expect(run.calculation_id).toBe(testData.calculation_id);
    expect(run.emissions_data_record_ids).toEqual(["EDR-001", "EDR-002"]);
    expect(run.methodology_id).toBe("METH-001");
    expect(run.assumption_ids).toEqual(["ASM-001"]);
    expect(run.input_values["activity_data"]).toBe("1000 kg");
    expect(run.output_values["total_emissions"]).toBe("2500 kgCO2e");
    expect(run.created_at).toBe("2025-06-15T10:00:00Z");
    expect(run.supersedes_record_id).toBeNull();
    expect(run.superseded_at).toBeNull();
  });

  it("has readonly fields", () => {
    const run = new CalculationRun(testData);
    expect(run.calculation_id).toBeDefined();
    expect(run.emissions_data_record_ids).toBeDefined();
    expect(run.methodology_id).toBeDefined();
    expect(run.input_values).toBeDefined();
    expect(run.arithmetic_steps).toBeDefined();
    expect(run.output_values).toBeDefined();
  });
});
