import { describe, it, expect } from "vitest";
import * as governance from "../../../src/governance/index.js";

describe("governance index", () => {
  it("exports recordDecision", () => {
    expect(governance.recordDecision).toBeDefined();
    expect(typeof governance.recordDecision).toBe("function");
  });

  it("exports recordAuthorization", () => {
    expect(governance.recordAuthorization).toBeDefined();
    expect(typeof governance.recordAuthorization).toBe("function");
  });

  it("exports recordOverride", () => {
    expect(governance.recordOverride).toBeDefined();
    expect(typeof governance.recordOverride).toBe("function");
  });

  it("exports input types (type-only exports)", () => {
    const exportedKeys = Object.keys(governance);

    expect(exportedKeys).toContain("recordDecision");
    expect(exportedKeys).toContain("recordAuthorization");
    expect(exportedKeys).toContain("recordOverride");
    expect(exportedKeys).toHaveLength(3);
  });
});
