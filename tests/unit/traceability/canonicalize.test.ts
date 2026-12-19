import { describe, it, expect } from "vitest";
import { canonicalizeForId } from "../../../src/traceability/canonicalize.js";

describe("canonicalizeForId", () => {
  it("produces sorted keys", () => {
    const result = canonicalizeForId({ b: 2, a: 1, c: 3 });
    expect(result).toBe('{"a":1,"b":2,"c":3}');
  });

  it("sorts nested object keys recursively", () => {
    const result = canonicalizeForId({ outer: { z: 1, a: 2 } });
    expect(result).toBe('{"outer":{"a":2,"z":1}}');
  });

  it("preserves array order", () => {
    const result = canonicalizeForId({ items: [3, 1, 2] });
    expect(result).toBe('{"items":[3,1,2]}');
  });

  it("produces no whitespace", () => {
    const result = canonicalizeForId({ key: "value" });
    expect(result).not.toMatch(/\s/);
  });

  it("is deterministic", () => {
    const input = { z: "last", a: "first", m: "middle" };
    const result1 = canonicalizeForId(input);
    const result2 = canonicalizeForId(input);
    expect(result1).toBe(result2);
  });
});
