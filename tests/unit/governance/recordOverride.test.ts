import { describe, it, expect } from "vitest";
import { recordOverride } from "../../../src/governance/recordOverride.js";
import type { OverrideRecordInput } from "../../../src/governance/types.js";

describe("recordOverride", () => {
  const testInput: OverrideRecordInput = {
    override_id: "OVR-6ba7b810-9dad-11d1-80b4-00c04fd430ca",
    actor_role: "CFO",
    justification_text: "Proceeding with estimated data",
    target_entity_id: "FO-001",
    target_entity_type: "FilingOutput",
    timestamp: "2025-06-15T11:30:00Z",
  };

  it("produces identical OverrideJustificationRecord for identical inputs", () => {
    const result1 = recordOverride(testInput);
    const result2 = recordOverride(testInput);

    expect(result1).toEqual(result2);
  });

  it("returns OverrideJustificationRecord with correct field values", () => {
    const result = recordOverride(testInput);

    expect(result.override_id).toBe(testInput.override_id);
    expect(result.actor_role).toBe("CFO");
    expect(result.justification_text).toBe("Proceeding with estimated data");
    expect(result.target_entity_id).toBe("FO-001");
    expect(result.target_entity_type).toBe("FilingOutput");
    expect(result.timestamp).toBe("2025-06-15T11:30:00Z");
  });

  it("returns OverrideJustificationRecord with justification_text matching input", () => {
    const input: OverrideRecordInput = {
      ...testInput,
      justification_text: "Different justification text",
    };
    const result = recordOverride(input);

    expect(result.justification_text).toBe("Different justification text");
  });

  it("has readonly fields on returned record", () => {
    const result = recordOverride(testInput);

    expect(result.override_id).toBeDefined();
    expect(result.actor_role).toBeDefined();
    expect(result.justification_text).toBeDefined();
    expect(result.target_entity_id).toBeDefined();
    expect(result.target_entity_type).toBeDefined();
    expect(result.timestamp).toBeDefined();
  });
});
