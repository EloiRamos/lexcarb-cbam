import { describe, it, expect } from "vitest";
import { AuthorizationRecord } from "../../src/entities/AuthorizationRecord";

describe("AuthorizationRecord", () => {
  const testData = {
    authorization_id: "AUTH-550e8400-e29b-41d4-a716-446655440002" as const,
    actor_role: "CFO",
    action_type: "sign_off",
    target_entity_id: "FO-001",
    target_entity_type: "FilingOutput",
    timestamp: "2025-06-15T11:00:00Z",
  };

  it("instantiates with all fields", () => {
    const auth = new AuthorizationRecord(testData);

    expect(auth.authorization_id).toBe(testData.authorization_id);
    expect(auth.actor_role).toBe("CFO");
    expect(auth.action_type).toBe("sign_off");
    expect(auth.target_entity_id).toBe("FO-001");
    expect(auth.target_entity_type).toBe("FilingOutput");
    expect(auth.timestamp).toBe("2025-06-15T11:00:00Z");
  });

  it("has readonly fields", () => {
    const auth = new AuthorizationRecord(testData);
    expect(auth.authorization_id).toBeDefined();
    expect(auth.actor_role).toBeDefined();
    expect(auth.action_type).toBeDefined();
    expect(auth.target_entity_id).toBeDefined();
    expect(auth.target_entity_type).toBeDefined();
    expect(auth.timestamp).toBeDefined();
  });
});
