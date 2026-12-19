import { describe, it, expect } from "vitest";
import { generateDeclaration } from "../../../src/artifacts/generateDeclaration.js";
import type { DeclarationInput } from "../../../src/artifacts/types.js";
import { CalculationRun, ArithmeticStepRecord } from "../../../src/entities/CalculationRun.js";

function makeCalculationRun(id: string): CalculationRun {
  return new CalculationRun({
    calculation_id: id as `CR-${string}`,
    emissions_data_record_ids: ["EDR-aaa1", "EDR-aaa2"],
    methodology_id: "METH-001",
    assumption_ids: ["ASM-001"],
    input_values: { activity_data: "1000.0000 kg", emission_factor: "1.8500 kgCO2e/kg" },
    arithmetic_steps: [
      new ArithmeticStepRecord({
        step: 1,
        expression: "activity_data × emission_factor",
        inputs: { activity_data: "1000.0000 kg", emission_factor: "1.8500 kgCO2e/kg" },
        result: "1850.0000 kgCO2e",
      }),
    ],
    output_values: { record_EDR_aaa1_result: "1850.0000 kgCO2e" },
    created_at: "2025-06-15T10:00:00Z",
    supersedes_record_id: null,
    superseded_at: null,
  });
}

function makeDeclarationInput(overrides?: Partial<DeclarationInput>): DeclarationInput {
  return {
    calculation_run: makeCalculationRun("CR-001"),
    declaration_id: "PD-001" as `PD-${string}`,
    created_at: "2025-06-15T11:00:00Z",
    importer_id: "IMP-001",
    product_category: "cement",
    methodology_summary: "Direct measurement methodology",
    assumptions_summary: ["Assumed default values for missing data"],
    ...overrides,
  };
}

describe("generateDeclaration", () => {
  it("produces deterministic output (same input → same output)", () => {
    const input = makeDeclarationInput();
    const result1 = generateDeclaration(input);
    const result2 = generateDeclaration(input);

    expect(result1.declaration_id).toBe(result2.declaration_id);
    expect(result1.calculation_run_id).toBe(result2.calculation_run_id);
    expect(result1.declared_inputs).toEqual(result2.declared_inputs);
    expect(result1.computed_outputs).toEqual(result2.computed_outputs);
    expect(result1.methodology_summary).toBe(result2.methodology_summary);
    expect(result1.assumptions_summary).toEqual(result2.assumptions_summary);
  });

  it("copies declared_inputs from CalculationRun.input_values exactly", () => {
    const input = makeDeclarationInput();
    const result = generateDeclaration(input);

    expect(result.declared_inputs).toEqual(input.calculation_run.input_values);
  });

  it("copies computed_outputs from CalculationRun.output_values exactly (no recomputation)", () => {
    const input = makeDeclarationInput();
    const result = generateDeclaration(input);

    expect(result.computed_outputs).toEqual(input.calculation_run.output_values);
  });

  it("references correct calculation_run_id", () => {
    const input = makeDeclarationInput();
    const result = generateDeclaration(input);

    expect(result.calculation_run_id).toBe(input.calculation_run.calculation_id);
  });

  it("populates all fields from inputs (no inferred values)", () => {
    const input = makeDeclarationInput();
    const result = generateDeclaration(input);

    expect(result.declaration_id).toBe("PD-001");
    expect(result.importer_id).toBe("IMP-001");
    expect(result.product_category).toBe("cement");
    expect(result.methodology_summary).toBe("Direct measurement methodology");
    expect(result.assumptions_summary).toEqual(["Assumed default values for missing data"]);
    expect(result.created_at).toBe("2025-06-15T11:00:00Z");
    expect(result.supersedes_record_id).toBeNull();
    expect(result.superseded_at).toBeNull();
  });

  it("produces no randomness in output", () => {
    const input = makeDeclarationInput();
    const results = Array.from({ length: 10 }, () => generateDeclaration(input));

    for (const r of results) {
      expect(r).toEqual(results[0]);
    }
  });
});
