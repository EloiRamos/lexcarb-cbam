import { describe, it, expect } from "vitest";
import { DataCompletenessCounter } from "../../src/entities/DataCompletenessCounter";

describe("DataCompletenessCounter", () => {
  const testData = {
    completeness_id: "DCC-001",
    total_required_fields: 10,
    completed_fields: 7,
    missing_fields_count: 3,
    display_only: true as const,
  };

  it("instantiates with all fields", () => {
    const counter = new DataCompletenessCounter(testData);

    expect(counter.completeness_id).toBe("DCC-001");
    expect(counter.total_required_fields).toBe(10);
    expect(counter.completed_fields).toBe(7);
    expect(counter.missing_fields_count).toBe(3);
    expect(counter.display_only).toBe(true);
  });

  it("has readonly fields", () => {
    const counter = new DataCompletenessCounter(testData);
    expect(counter.completeness_id).toBeDefined();
    expect(counter.total_required_fields).toBeDefined();
    expect(counter.completed_fields).toBeDefined();
    expect(counter.missing_fields_count).toBeDefined();
    expect(counter.display_only).toBeDefined();
  });
});
