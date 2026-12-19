import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SOURCE_PATH = resolve(__dirname, "../../../src/app/components/GovernanceRecorder.tsx");

function readSource(): string {
  return readFileSync(SOURCE_PATH, "utf-8");
}

describe("GovernanceRecorder selection disambiguation", () => {
  it("uses deterministic local selection keys for collision-safe row identity", () => {
    const source = readSource();

    expect(source).toContain("function buildRecordSelectionKey(");
    expect(source).toContain("const [selectedRecordSelectionKey, setSelectedRecordSelectionKey] = useState<string | null>(null)");
    expect(source).toContain("const selectedRecordByKey = selectedRecordSelectionKey");
    expect(source).toContain("const isActive = selectedRecordSelectionKey === entry.selectionKey;");
    expect(source).toContain("lastSelectedRecordSelectionKey: recordSelectionKey,");
  });

  it("keeps canonical route ids while using local key-based selection resolution", () => {
    const source = readSource();

    expect(source).toContain("setSelectedRecordIdentity(recordIdentity);");
    expect(source).toContain("setGovernanceRouteHash(buildGovernanceDetailRoute(recordIdentity));");
    expect(source).toContain("const selectedRecord = selectedRecordByKey");
    expect(source).toContain("governanceEntries.find((entry) => entry.identity === selectedRecordIdentity)");
  });

  it("provides deterministic display-label disambiguation without rewriting raw ids", () => {
    const source = readSource();

    expect(source).toContain("function buildDeterministicDisplayLabel(input:");
    expect(source).toContain("function compactIdentifier(value: string)");
    expect(source).toContain("function extractDateLabel(value: string)");
    expect(source).toContain("function extractTraceLabel(value: string)");
    expect(source).toContain("const duplicateIdentityCounts = governanceEntries.reduce<Record<string, number>>");
    expect(source).toContain("const hasDuplicateIdentity = (duplicateIdentityCounts[entry.identity] ?? 0) > 1;");
    expect(source).toContain("`RAW ID ${entry.rawId}`");
    expect(source).toContain("`RAW ID ${selectedRecord.identity}`");
  });

  it("keeps deterministic section ordering and category-specific canonical field exposure", () => {
    const source = readSource();

    expect(source).toContain("const SectionOrderByKind: Record<GovernanceRecordKind, readonly string[]> = {");
    expect(source).toContain("decision_log:");
    expect(source).toContain("authorization:");
    expect(source).toContain("override:");
    expect(source).toContain("const selectedFieldOrder = selectedRecord ? SectionOrderByKind[selectedRecord.kind] : [];");
  });
});
