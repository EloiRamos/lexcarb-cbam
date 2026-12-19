import { describe, it, expect } from "vitest";
import { EmissionsDataRecord } from "../../src/entities/EmissionsDataRecord";

describe("EmissionsDataRecord", () => {
  const testData = {
    record_id: "EDR-550e8400-e29b-41d4-a716-446655440000" as const,
    importer_id: "IMP-001",
    supplier_id: "SUP-001",
    declared_value: 2.5,
    declared_unit: "kgCO2e",
    declared_source_type: "actual",
    declared_emission_factor: 1.85,
    declared_emission_factor_unit: "kgCO2e/kg",
    declared_emission_factor_source: "actual",
    declared_result_unit: "kgCO2e",
    declaration_timestamp: "2025-06-15T09:00:00Z",
    supersedes_record_id: null,
    superseded_at: null,
  };

  it("instantiates with all fields", () => {
    const record = new EmissionsDataRecord(testData);

    expect(record.record_id).toBe(testData.record_id);
    expect(record.importer_id).toBe("IMP-001");
    expect(record.supplier_id).toBe("SUP-001");
    expect(record.declared_value).toBe(2.5);
    expect(record.declared_unit).toBe("kgCO2e");
    expect(record.declared_source_type).toBe("actual");
    expect(record.declared_emission_factor).toBe(1.85);
    expect(record.declared_emission_factor_unit).toBe("kgCO2e/kg");
    expect(record.declared_emission_factor_source).toBe("actual");
    expect(record.declared_result_unit).toBe("kgCO2e");
    expect(record.declaration_timestamp).toBe("2025-06-15T09:00:00Z");
    expect(record.supersedes_record_id).toBeNull();
    expect(record.superseded_at).toBeNull();
  });

  it("instantiates with supersede fields populated", () => {
    const record = new EmissionsDataRecord({
      ...testData,
      supersedes_record_id: "EDR-previous-001",
      superseded_at: "2025-06-16T10:00:00Z",
    });

    expect(record.supersedes_record_id).toBe("EDR-previous-001");
    expect(record.superseded_at).toBe("2025-06-16T10:00:00Z");
  });

  it("has readonly fields", () => {
    const record = new EmissionsDataRecord(testData);
    expect(record.record_id).toBeDefined();
    expect(record.importer_id).toBeDefined();
    expect(record.supplier_id).toBeDefined();
    expect(record.declared_value).toBeDefined();
    expect(record.declared_unit).toBeDefined();
    expect(record.declared_source_type).toBeDefined();
    expect(record.declared_emission_factor).toBeDefined();
    expect(record.declared_emission_factor_unit).toBeDefined();
    expect(record.declared_result_unit).toBeDefined();
    expect(record.declaration_timestamp).toBeDefined();
  });
});
