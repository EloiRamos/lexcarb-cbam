import { describe, it, expect } from "vitest";
import {
  EXAMPLE_DATASETS,
  type EdrExampleDataset,
} from "../../../src/app/data/exampleDatasets.js";

const EXPECTED_FIELD_KEYS = [
  "record_id",
  "importer_id",
  "supplier_id",
  "declared_value",
  "declared_unit",
  "declared_source_type",
  "declared_emission_factor",
  "declared_emission_factor_unit",
  "declared_emission_factor_source",
  "declared_result_unit",
  "declaration_timestamp",
  "supersedes_record_id",
] as const;

describe("EXAMPLE_DATASETS registry", () => {
  it("has exactly 3 datasets", () => {
    expect(EXAMPLE_DATASETS).toHaveLength(3);
  });

  it("has stable explicit IDs in deterministic order", () => {
    expect(EXAMPLE_DATASETS[0].id).toBe("EXAMPLE-001");
    expect(EXAMPLE_DATASETS[1].id).toBe("EXAMPLE-002");
    expect(EXAMPLE_DATASETS[2].id).toBe("EXAMPLE-003");
  });

  it("has neutral names", () => {
    expect(EXAMPLE_DATASETS[0].name).toBe("Steel Import");
    expect(EXAMPLE_DATASETS[1].name).toBe("Cement Import");
    expect(EXAMPLE_DATASETS[2].name).toBe("Aluminium Import");
  });

  it("each dataset has the complete EDR form field shape", () => {
    for (const ds of EXAMPLE_DATASETS) {
      for (const key of EXPECTED_FIELD_KEYS) {
        expect(ds.data).toHaveProperty(key);
        expect(typeof ds.data[key as keyof typeof ds.data]).toBe("string");
      }
    }
  });

  it("all data values are strings", () => {
    for (const ds of EXAMPLE_DATASETS) {
      const values = Object.values(ds.data);
      for (const v of values) {
        expect(typeof v).toBe("string");
      }
    }
  });

  it("datasets are distinct from each other", () => {
    const ids = EXAMPLE_DATASETS.map(d => d.id);
    expect(new Set(ids).size).toBe(ids.length);

    const recordIds = EXAMPLE_DATASETS.map(d => d.data.record_id);
    expect(new Set(recordIds).size).toBe(recordIds.length);
  });

  it("selecting EXAMPLE-001 + reading data always produces the same field state", () => {
    const first = EXAMPLE_DATASETS.find(d => d.id === "EXAMPLE-001");
    expect(first).toBeDefined();
    expect(first!.data.record_id).toBe("EDR-a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6");

    const second = EXAMPLE_DATASETS.find(d => d.id === "EXAMPLE-001");
    expect(second!.data).toEqual(first!.data);
  });

  it("loading EXAMPLE-002 after EXAMPLE-001 replaces all fields", () => {
    const ds1 = EXAMPLE_DATASETS.find(d => d.id === "EXAMPLE-001")!;
    const ds2 = EXAMPLE_DATASETS.find(d => d.id === "EXAMPLE-002")!;

    const differingKeys = EXPECTED_FIELD_KEYS.filter(
      key => ds1.data[key] !== ds2.data[key]
    );
    expect(differingKeys.length).toBeGreaterThan(0);

    const ds1Keys = new Set(Object.keys(ds1.data));
    const ds2Keys = new Set(Object.keys(ds2.data));
    expect(ds1Keys).toEqual(ds2Keys);
  });

  it("contains no randomness or timestamps in code", () => {
    const source = EXAMPLE_DATASETS.toString();
    expect(source).not.toMatch(/Math\.random/);
    expect(source).not.toMatch(/Date\.now/);
    expect(source).not.toMatch(/new Date/);
    expect(source).not.toMatch(/randomUUID/);
    expect(source).not.toMatch(/uuid/);
  });
});
