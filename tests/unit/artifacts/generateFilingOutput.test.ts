import { describe, it, expect } from "vitest";
import { generateFilingOutput } from "../../../src/artifacts/generateFilingOutput.js";
import type { FilingOutputInput } from "../../../src/artifacts/types.js";
import { CBAMProductDeclaration } from "../../../src/entities/CBAMProductDeclaration.js";

function makeDeclaration(): CBAMProductDeclaration {
  return new CBAMProductDeclaration({
    declaration_id: "PD-001" as `PD-${string}`,
    importer_id: "IMP-001",
    product_category: "cement",
    calculation_run_id: "CR-001",
    declared_inputs: { activity_data: "1000.0000 kg", emission_factor: "1.8500 kgCO2e/kg" },
    computed_outputs: { record_EDR_aaa1_result: "1850.0000 kgCO2e" },
    methodology_summary: "Direct measurement methodology",
    assumptions_summary: ["Assumed default values for missing data"],
    created_at: "2025-06-15T11:00:00Z",
    supersedes_record_id: null,
    superseded_at: null,
  });
}

function makeFilingInput(overrides?: Partial<FilingOutputInput>): FilingOutputInput {
  return {
    declaration: makeDeclaration(),
    filing_id: "FO-001" as `FO-${string}`,
    created_at: "2025-06-15T12:00:00Z",
    reporting_period_start: "2025-01-01",
    reporting_period_end: "2025-12-31",
    eu_reference_dataset_id: "EU-CBAM-Annex-I",
    eu_reference_as_of_date: "2025-01-01",
    supersedes_record_id: null,
    superseded_at: null,
    ...overrides,
  };
}

describe("generateFilingOutput", () => {
  it("produces deterministic output with identical integrity_hash", () => {
    const input = makeFilingInput();
    const result1 = generateFilingOutput(input);
    const result2 = generateFilingOutput(input);

    expect(result1).toEqual(result2);
    expect(result1.integrity_hash).toBe(result2.integrity_hash);
  });

  it("copies computed_values from declaration computed_outputs exactly (no recomputation)", () => {
    const input = makeFilingInput();
    const result = generateFilingOutput(input);

    expect(result.computed_values).toEqual(input.declaration.computed_outputs);
  });

  it("produces a 64-character lowercase hex integrity_hash", () => {
    const input = makeFilingInput();
    const result = generateFilingOutput(input);

    expect(result.integrity_hash).toHaveLength(64);
    expect(result.integrity_hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("produces different hashes for different inputs", () => {
    const input1 = makeFilingInput({ reporting_period_start: "2025-01-01" });
    const input2 = makeFilingInput({ reporting_period_start: "2025-07-01" });
    const result1 = generateFilingOutput(input1);
    const result2 = generateFilingOutput(input2);

    expect(result1.integrity_hash).not.toBe(result2.integrity_hash);
  });

  it("preserves eu_reference_dataset_id and eu_reference_as_of_date as-is", () => {
    const input = makeFilingInput();
    const result = generateFilingOutput(input);

    expect(result.eu_reference_dataset_id).toBe("EU-CBAM-Annex-I");
    expect(result.eu_reference_as_of_date).toBe("2025-01-01");
  });

  it("populates all fields correctly", () => {
    const input = makeFilingInput();
    const result = generateFilingOutput(input);

    expect(result.filing_id).toBe("FO-001");
    expect(result.declaration_id).toBe("PD-001");
    expect(result.reporting_period_start).toBe("2025-01-01");
    expect(result.reporting_period_end).toBe("2025-12-31");
    expect(result.calculation_run_id).toBe("CR-001");
    expect(result.created_at).toBe("2025-06-15T12:00:00Z");
    expect(result.supersedes_record_id).toBeNull();
    expect(result.superseded_at).toBeNull();
  });

  it("contains no compliance assertion fields", () => {
    const input = makeFilingInput();
    const result = generateFilingOutput(input);
    const keys = Object.keys(result);

    expect(keys).not.toContain("compliance_status");
    expect(keys).not.toContain("pass_fail");
    expect(keys).not.toContain("score");
    expect(keys).not.toContain("validation_result");
  });
});
