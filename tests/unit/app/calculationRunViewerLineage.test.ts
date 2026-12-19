import { describe, expect, it } from "vitest";
import { extractEdrReferences } from "../../../src/app/components/CalculationRunViewer.js";

describe("CalculationRunViewer lineage extraction", () => {
  it("extracts lineage from current CalculationRun shape with emissions_data_record_ids and input_values", () => {
    const record: Record<string, unknown> = {
      calculation_id: "CR-001",
      emissions_data_record_ids: ["EDR-001", "EDR-002"],
      input_values: {
        "record_EDR-001_activity_data": "1000.0000 kg",
        "record_EDR-001_emission_factor": "1.8500 kgCO2e/kg",
        "record_EDR-002_activity_data": "500.0000 tonnes",
        "record_EDR-002_emission_factor": "2.5000 kgCO2e/tonne",
      },
      arithmetic_steps: [
        {
          step: 1,
          expression: "activity_data × emission_factor",
          inputs: {
            activity_data: "1000.0000 kg",
            emission_factor: "1.8500 kgCO2e/kg",
          },
          result: "1850.0000 kgCO2e",
        },
      ],
    };

    expect(extractEdrReferences(record)).toEqual(["EDR-001", "EDR-002"]);
  });

  it("extracts lineage from arithmetic_steps.inputs explicit id arrays", () => {
    const record: Record<string, unknown> = {
      arithmetic_steps: [
        { inputs: { edr_ids: ["EDR-100", "EDR-200"] } },
        { inputs: { emissions_data_record_ids: ["EDR-200", "EDR-300"] } },
      ],
    };

    expect(extractEdrReferences(record)).toEqual(["EDR-100", "EDR-200", "EDR-300"]);
  });

  it("returns empty list for missing lineage references", () => {
    const record: Record<string, unknown> = {
      calculation_id: "CR-empty",
      input_values: {},
      arithmetic_steps: [],
    };

    expect(extractEdrReferences(record)).toEqual([]);
  });

  it("does not infer synthetic EDR IDs from non-lineage fields", () => {
    const record: Record<string, unknown> = {
      input_values: {
        "record_EDR-999_activity_data": "1000.0000 kg",
        some_text: "EDR-should-not-be-inferred",
      },
      arithmetic_steps: [
        {
          inputs: {
            activity_data: "EDR-not-explicit",
            emission_factor: "1.0000 kgCO2e/kg",
          },
        },
      ],
    };

    expect(extractEdrReferences(record)).toEqual([]);
  });

  it("returns deterministic lineage output for identical input", () => {
    const record: Record<string, unknown> = {
      emissions_data_record_ids: ["EDR-010", "EDR-020"],
      input_values: {
        "record_EDR-010_activity_data": "10.0000 kg",
      },
      arithmetic_steps: [
        { inputs: { edr_ids: ["EDR-999"] } },
      ],
    };

    const first = extractEdrReferences(record);
    const second = extractEdrReferences(record);

    expect(first).toEqual(["EDR-010", "EDR-020"]);
    expect(second).toEqual(first);
  });
});
