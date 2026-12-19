import { describe, expect, it } from "vitest";
import { autoAlignHeaders, normalizeColumnMapping } from "../../../src/app/components/import/ColumnMapper.js";

describe("column mapper field alignment", () => {
  it("maps canonical superseded_at header to superseded_at", () => {
    const mapping = autoAlignHeaders(["superseded_at"]);
    expect(mapping).toEqual({ 0: "superseded_at" });
  });

  it("maps legacy supersedes_at header to canonical superseded_at", () => {
    const mapping = autoAlignHeaders(["supersedes_at"]);
    expect(mapping).toEqual({ 0: "superseded_at" });
  });

  it("normalizes legacy mapped field to canonical and suppresses duplicates", () => {
    const normalized = normalizeColumnMapping({
      0: "supersedes_at",
      1: "superseded_at",
      2: "record_id",
    });

    expect(normalized).toEqual({
      0: "superseded_at",
      1: null,
      2: "record_id",
    });
  });

  it("returns deterministic mapping output for identical legacy/canonical inputs", () => {
    const input = {
      2: "supersedes_at",
      0: "record_id",
      1: "superseded_at",
    } as const;

    const first = normalizeColumnMapping(input);
    const second = normalizeColumnMapping(input);

    expect(first).toEqual({
      0: "record_id",
      1: "superseded_at",
      2: null,
    });
    expect(second).toEqual(first);
  });
});
