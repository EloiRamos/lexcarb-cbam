import { describe, it, expect } from "vitest";
import { OverrideJustificationRecord } from "../../src/entities/OverrideJustificationRecord";

describe("OverrideJustificationRecord", () => {
  const testData = {
    override_id: "OVR-6ba7b810-9dad-11d1-80b4-00c04fd430ca" as const,
    actor_role: "CFO",
    justification_text: "Proceeding with estimated data",
    target_entity_id: "FO-001",
    target_entity_type: "FilingOutput",
    timestamp: "2025-06-15T11:30:00Z",
  };

  it("instantiates with all fields", () => {
    const record = new OverrideJustificationRecord(testData);

    expect(record.override_id).toBe(testData.override_id);
    expect(record.actor_role).toBe("CFO");
    expect(record.justification_text).toBe("Proceeding with estimated data");
    expect(record.target_entity_id).toBe("FO-001");
    expect(record.target_entity_type).toBe("FilingOutput");
    expect(record.timestamp).toBe("2025-06-15T11:30:00Z");
  });

  it("has readonly fields", () => {
    const record = new OverrideJustificationRecord(testData);
    expect(record.override_id).toBeDefined();
    expect(record.actor_role).toBeDefined();
    expect(record.justification_text).toBeDefined();
    expect(record.target_entity_id).toBeDefined();
    expect(record.target_entity_type).toBeDefined();
    expect(record.timestamp).toBeDefined();
  });
});
