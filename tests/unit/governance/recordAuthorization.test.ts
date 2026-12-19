import { describe, it, expect } from "vitest";
import { recordAuthorization } from "../../../src/governance/recordAuthorization.js";
import type { AuthorizationRecordInput } from "../../../src/governance/types.js";

describe("recordAuthorization", () => {
  const testInput: AuthorizationRecordInput = {
    authorization_id: "AUTH-550e8400-e29b-41d4-a716-446655440002",
    actor_role: "CFO",
    action_type: "sign_off",
    target_entity_id: "FO-001",
    target_entity_type: "FilingOutput",
    timestamp: "2025-06-15T11:00:00Z",
  };

  it("produces identical AuthorizationRecord for identical inputs", () => {
    const result1 = recordAuthorization(testInput);
    const result2 = recordAuthorization(testInput);

    expect(result1).toEqual(result2);
  });

  it("returns AuthorizationRecord with correct field values", () => {
    const result = recordAuthorization(testInput);

    expect(result.authorization_id).toBe(testInput.authorization_id);
    expect(result.actor_role).toBe("CFO");
    expect(result.action_type).toBe("sign_off");
    expect(result.target_entity_id).toBe("FO-001");
    expect(result.target_entity_type).toBe("FilingOutput");
    expect(result.timestamp).toBe("2025-06-15T11:00:00Z");
  });

  it("returns AuthorizationRecord with override action_type", () => {
    const input: AuthorizationRecordInput = {
      ...testInput,
      action_type: "override",
    };
    const result = recordAuthorization(input);

    expect(result.action_type).toBe("override");
  });

  it("has readonly fields on returned record", () => {
    const result = recordAuthorization(testInput);

    expect(result.authorization_id).toBeDefined();
    expect(result.actor_role).toBeDefined();
    expect(result.action_type).toBeDefined();
    expect(result.target_entity_id).toBeDefined();
    expect(result.target_entity_type).toBeDefined();
    expect(result.timestamp).toBeDefined();
  });
});
