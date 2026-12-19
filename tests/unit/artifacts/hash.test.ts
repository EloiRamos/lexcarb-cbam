import { describe, it, expect } from "vitest";
import { sortKeysDeep, canonicalize, computeHash } from "../../../src/artifacts/hash.js";

describe("sortKeysDeep", () => {
  it("sorts top-level keys lexicographically", () => {
    const input = { z: 1, a: 2, m: 3 };
    const result = sortKeysDeep(input) as Record<string, unknown>;
    const keys = Object.keys(result);
    expect(keys).toEqual(["a", "m", "z"]);
  });

  it("sorts nested object keys recursively", () => {
    const input = { outer: { z: 1, a: 2 }, b: 3 };
    const result = sortKeysDeep(input) as Record<string, unknown>;
    const inner = result["outer"] as Record<string, unknown>;
    const keys = Object.keys(inner);
    expect(keys).toEqual(["a", "z"]);
  });

  it("preserves array order (does not sort arrays)", () => {
    const input = { items: [{ z: 1 }, { a: 2 }] };
    const result = sortKeysDeep(input) as Record<string, unknown>;
    const arr = result["items"] as Record<string, unknown>[];
    expect(Object.keys(arr[0])).toEqual(["z"]);
    expect(Object.keys(arr[1])).toEqual(["a"]);
  });

  it("preserves primitive values unchanged", () => {
    const input = { str: "hello", num: 42, bool: true, nil: null };
    const result = sortKeysDeep(input) as Record<string, unknown>;
    expect(result["str"]).toBe("hello");
    expect(result["num"]).toBe(42);
    expect(result["bool"]).toBe(true);
    expect(result["nil"]).toBe(null);
  });
});

describe("canonicalize", () => {
  it("produces sorted JSON with no whitespace", () => {
    const input = { z: 1, a: 2 };
    const result = canonicalize(input);
    expect(result).toBe('{"a":2,"z":1}');
  });

  it("sorts nested keys recursively in output", () => {
    const input = { outer: { z: 1, a: 2 } };
    const result = canonicalize(input);
    expect(result).toBe('{"outer":{"a":2,"z":1}}');
  });

  it("is deterministic: same input always produces same output", () => {
    const input = { b: { d: 4, c: 3 }, a: 1 };
    const result1 = canonicalize(input);
    const result2 = canonicalize(input);
    expect(result1).toBe(result2);
  });
});

describe("computeHash", () => {
  it("produces a 64-character lowercase hex string", () => {
    const artifact = { a: 1, b: "test" };
    const hash = computeHash(artifact, "integrity_hash");
    expect(hash).toHaveLength(64);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("excludes the specified field from hash input", () => {
    const art1 = { a: 1, b: "test", integrity_hash: "should-be-ignored" };
    const art2 = { a: 1, b: "test" };
    const hash1 = computeHash(art1, "integrity_hash");
    const hash2 = computeHash(art2, "integrity_hash");
    expect(hash1).toBe(hash2);
  });

  it("produces different hashes for different inputs", () => {
    const art1 = { a: 1, b: "test1" };
    const art2 = { a: 1, b: "test2" };
    const hash1 = computeHash(art1, "integrity_hash");
    const hash2 = computeHash(art2, "integrity_hash");
    expect(hash1).not.toBe(hash2);
  });

  it("is deterministic: same input always produces same hash", () => {
    const artifact = { z: 1, a: "hello", nested: { b: 2, a: 1 } };
    const hash1 = computeHash(artifact, "integrity_hash");
    const hash2 = computeHash(artifact, "integrity_hash");
    expect(hash1).toBe(hash2);
  });
});
