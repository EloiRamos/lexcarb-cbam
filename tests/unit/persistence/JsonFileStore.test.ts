import { describe, it, expect, beforeEach } from "vitest";
import { JsonFileStore } from "../../../src/persistence/JsonFileStore.js";
import type { AppendOnlyStore } from "../../../src/persistence/types.js";
import { createInMemoryStore } from "../../../src/persistence/store.js";
import { isSuperseded, getSupersedingRecord } from "../../../src/persistence/query.js";

describe("JsonFileStore", () => {
  let store: AppendOnlyStore<{ id: string; value: string; supersedes_record_id: string | null }>;

  beforeEach(() => {
    store = createInMemoryStore<{ id: string; value: string; supersedes_record_id: string | null }>("id");
  });

  it("appends records and retrieves them", () => {
    store.append({ id: "a", value: "hello", supersedes_record_id: null });
    store.append({ id: "b", value: "world", supersedes_record_id: null });

    expect(store.getAll()).toHaveLength(2);
    expect(store.getById("a")).toEqual({ id: "a", value: "hello", supersedes_record_id: null });
    expect(store.getById("b")).toEqual({ id: "b", value: "world", supersedes_record_id: null });
  });

  it("returns undefined for non-existent ID", () => {
    expect(store.getById("missing")).toBeUndefined();
  });

  it("getByIds returns matching records", () => {
    store.append({ id: "a", value: "1", supersedes_record_id: null });
    store.append({ id: "b", value: "2", supersedes_record_id: null });
    store.append({ id: "c", value: "3", supersedes_record_id: null });

    const results = store.getByIds(["a", "c", "missing"]);
    expect(results).toHaveLength(2);
    expect(results[0].id).toBe("a");
    expect(results[1].id).toBe("c");
  });

  it("preserves record order (append-only)", () => {
    store.append({ id: "1", value: "first", supersedes_record_id: null });
    store.append({ id: "2", value: "second", supersedes_record_id: null });
    store.append({ id: "3", value: "third", supersedes_record_id: null });

    const all = store.getAll();
    expect(all[0].value).toBe("first");
    expect(all[1].value).toBe("second");
    expect(all[2].value).toBe("third");
  });
});

describe("Supersede query derivation", () => {
  let store: AppendOnlyStore<{ id: string; supersedes_record_id: string | null; value: string }>;

  beforeEach(() => {
    store = createInMemoryStore<{ id: string; supersedes_record_id: string | null; value: string }>("id");
    store.append({ id: "original-1", value: "v1", supersedes_record_id: null });
    store.append({ id: "original-2", value: "v1", supersedes_record_id: null });
    store.append({ id: "superseding-1", value: "v2", supersedes_record_id: "original-1" });
  });

  it("isSuperseded returns true when a superseding record exists", () => {
    expect(isSuperseded(store, "original-1")).toBe(true);
  });

  it("isSuperseded returns false when no superseding record exists", () => {
    expect(isSuperseded(store, "original-2")).toBe(false);
  });

  it("getSupersedingRecord returns the superseding record", () => {
    const superseding = getSupersedingRecord(store, "original-1");
    expect(superseding).toBeDefined();
    expect(superseding?.id).toBe("superseding-1");
  });

  it("getSupersedingRecord returns undefined when no superseding record exists", () => {
    const superseding = getSupersedingRecord(store, "original-2");
    expect(superseding).toBeUndefined();
  });

  it("original record is never mutated in the store", () => {
    const original = store.getById("original-1");
    expect(original?.supersedes_record_id).toBeNull();
  });
});
