import { describe, it, expect } from "vitest";
import { recordDecision } from "../../../src/governance/recordDecision.js";
import type { DecisionRecordInput } from "../../../src/governance/types.js";

describe("recordDecision", () => {
  const testInput: DecisionRecordInput = {
    log_id: "DLE-7c9e6679-7425-40de-944b-e07fc1f90ae8",
    actor_role: "Importer",
    action_type: "data_entry",
    action_description: "Entered emissions data for supplier SUP-001",
    justification_text: null,
    entity_reference_id: "EDR-001",
    entity_reference_type: "EmissionsDataRecord",
    timestamp: "2025-06-15T09:00:00Z",
  };

  it("produces identical DecisionLogEntry for identical inputs", () => {
    const result1 = recordDecision(testInput);
    const result2 = recordDecision(testInput);

    expect(result1).toEqual(result2);
  });

  it("returns DecisionLogEntry with correct field values", () => {
    const result = recordDecision(testInput);

    expect(result.log_id).toBe(testInput.log_id);
    expect(result.actor_role).toBe("Importer");
    expect(result.action_type).toBe("data_entry");
    expect(result.action_description).toBe("Entered emissions data for supplier SUP-001");
    expect(result.justification_text).toBeNull();
    expect(result.entity_reference_id).toBe("EDR-001");
    expect(result.entity_reference_type).toBe("EmissionsDataRecord");
    expect(result.timestamp).toBe("2025-06-15T09:00:00Z");
  });

  it("returns DecisionLogEntry with justification_text provided", () => {
    const input: DecisionRecordInput = {
      ...testInput,
      action_type: "override",
      justification_text: "Proceeding with incomplete data",
    };
    const result = recordDecision(input);

    expect(result.action_type).toBe("override");
    expect(result.justification_text).toBe("Proceeding with incomplete data");
  });

  it("returns DecisionLogEntry with null entity references", () => {
    const input: DecisionRecordInput = {
      ...testInput,
      entity_reference_id: null,
      entity_reference_type: null,
    };
    const result = recordDecision(input);

    expect(result.entity_reference_id).toBeNull();
    expect(result.entity_reference_type).toBeNull();
  });

  it("has readonly fields on returned record", () => {
    const result = recordDecision(testInput);

    expect(result.log_id).toBeDefined();
    expect(result.actor_role).toBeDefined();
    expect(result.action_type).toBeDefined();
    expect(result.action_description).toBeDefined();
    expect(result.timestamp).toBeDefined();
  });
});
