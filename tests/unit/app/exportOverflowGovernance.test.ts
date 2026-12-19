import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SOURCE_PATH = resolve(__dirname, "../../../src/app/components/ExportPanel.tsx");

function readSource(): string {
  return readFileSync(SOURCE_PATH, "utf-8");
}

describe("ExportPanel overflow governance", () => {
  it("keeps wrap/break behavior for dense ids and values", () => {
    const source = readSource();

    expect(source).toContain("overflowWrap: \"anywhere\"");
    expect(source).toContain("wordBreak: \"break-word\" as const");
    expect(source).toContain("minWidth: 0");
  });

  it("does not introduce overflow-hiding shortcuts", () => {
    const source = readSource();

    expect(source).not.toContain('overflowX: "hidden"');
    expect(source).not.toContain("overflow-x: hidden");
    expect(source).not.toContain('overflowY: "hidden"');
    expect(source).not.toContain("overflow-y: hidden");
  });

  it("captures deterministic mobile restoration state for query/filter/chunk/page/scroll/selected/visible", () => {
    const source = readSource();

    expect(source).toContain("type ListStateSnapshot = {");
    expect(source).toContain("readonly listQuery: string;");
    expect(source).toContain("readonly listKindFilter: ArtifactKind;");
    expect(source).toContain("readonly listChunkSize: number;");
    expect(source).toContain("readonly listPage: number;");
    expect(source).toContain("readonly listScrollTop: number;");
    expect(source).toContain("readonly visibleCount: number;");
    expect(source).toContain("readonly selectedFilingId: string;");
    expect(source).toContain("readonly selectedAuditId: string;");
    expect(source).toContain("pendingListRestoreRef.current = true;");
  });
});
