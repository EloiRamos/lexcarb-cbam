import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SOURCE_PATH = resolve(__dirname, "../../../src/app/components/EDRViewer.tsx");

function readSource(): string {
  return readFileSync(SOURCE_PATH, "utf-8");
}

describe("EDR local-state-only model", () => {
  it("defines deterministic local selection key and key ownership state", () => {
    const source = readSource();

    expect(source).toContain("function buildEdrSelectionKey(recordId: string, declarationTimestamp: string, sourceIndex: number): string {");
    expect(source).toContain("return `${recordId}::${declarationTimestamp}::${sourceIndex}`;");
    expect(source).toContain("const [selectedEdrSelectionKey, setSelectedEdrSelectionKey] = useState<string | null>(null);");
    expect(source).toContain("const [mobileScreenMode, setMobileScreenMode] = useState<MobileScreenMode>(\"list\");");
    expect(source).toContain("const [detailRawExpanded, setDetailRawExpanded] = useState(false);");
  });

  it("keeps selection local-only and blocks route/hash/storage coupling", () => {
    const source = readSource();

    expect(source).not.toContain("window.location.hash");
    expect(source).not.toContain("hashchange");
    expect(source).not.toContain("localStorage");
    expect(source).not.toContain("sessionStorage");
    expect(source).not.toContain("#edr/");
  });

  it("resets or invalidates selection deterministically by local lifecycle", () => {
    const source = readSource();

    expect(source).toContain("setListPage(0);");
    expect(source).toContain("setSelectedEdrSelectionKey(null);");
    expect(source).toContain("setDetailRawExpanded(false);");
    expect(source).toContain("setMobileScreenMode(\"list\");");
    expect(source).toContain("const hasSelection = entries.some((entry) => entry.selectionKey === selectedEdrSelectionKey);");
    expect(source).toContain("const hasVisibleSelection = listChunk.pageRows.some((entry) => entry.selectionKey === selectedEdrSelectionKey);");
  });

  it("does not auto-open detail on mount", () => {
    const source = readSource();

    expect(source).toContain("useState<string | null>(null)");
    expect(source).not.toContain("setSelectedEdrSelectionKey(entries[0]");
    expect(source).not.toContain("setSelectedEdrSelectionKey(filteredEntries[0]");
    expect(source).not.toContain("setSelectedEdrSelectionKey(records[0]");
  });
});
