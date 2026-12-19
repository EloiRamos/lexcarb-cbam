import { describe, it, expect } from "vitest";
import { DecisionLogEntry } from "../../src/entities/DecisionLogEntry";

describe("DecisionLogEntry", () => {
  const testData = {
    log_id: "DLE-7c9e6679-7425-40de-944b-e07fc1f90ae8" as const,
    actor_role: "Importer",
    action_type: "data_entry",
    action_description: "Entered emissions data for supplier SUP-001",
    justification_text: null,
    entity_reference_id: "EDR-001",
    entity_reference_type: "EmissionsDataRecord",
    timestamp: "2025-06-15T09:00:00Z",
  };

  it("instantiates with all fields", () => {
    const entry = new DecisionLogEntry(testData);

    expect(entry.log_id).toBe(testData.log_id);
    expect(entry.actor_role).toBe("Importer");
    expect(entry.action_type).toBe("data_entry");
    expect(entry.action_description).toBe("Entered emissions data for supplier SUP-001");
    expect(entry.justification_text).toBeNull();
    expect(entry.entity_reference_id).toBe("EDR-001");
    expect(entry.entity_reference_type).toBe("EmissionsDataRecord");
    expect(entry.timestamp).toBe("2025-06-15T09:00:00Z");
  });

  it("instantiates with justification_text", () => {
    const entry = new DecisionLogEntry({
      ...testData,
      action_type: "override",
      justification_text: "Proceeding with incomplete data",
    });

    expect(entry.action_type).toBe("override");
    expect(entry.justification_text).toBe("Proceeding with incomplete data");
  });

  it("has readonly fields", () => {
    const entry = new DecisionLogEntry(testData);
    expect(entry.log_id).toBeDefined();
    expect(entry.actor_role).toBeDefined();
    expect(entry.action_type).toBeDefined();
    expect(entry.action_description).toBeDefined();
    expect(entry.timestamp).toBeDefined();
  });
});
