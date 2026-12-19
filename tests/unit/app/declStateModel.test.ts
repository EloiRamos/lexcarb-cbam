import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SOURCE_PATH = resolve(__dirname, "../../../src/app/components/DeclarationViewer.tsx");

function readSource(): string {
  return readFileSync(SOURCE_PATH, "utf-8");
}

describe("Declaration local-state model", () => {
  it("defines deterministic local selection key and selection ownership state", () => {
    const source = readSource();

    expect(source).toContain("function buildDeclarationSelectionKey(declarationId: string, createdAt: string, sourceIndex: number): string {");
    expect(source).toContain("return `${declarationId}::${createdAt}::${sourceIndex}`;");
    expect(source).toContain("const [selectedDeclSelectionKey, setSelectedDeclSelectionKey] = useState<string | null>(null);");
    expect(source).toContain("const [mobileScreenMode, setMobileScreenMode] = useState<MobileScreenMode>(\"list\");");
    expect(source).toContain("const [detailRawExpanded, setDetailRawExpanded] = useState(false);");
  });

  it("keeps selection local-only and blocks route/hash/storage coupling", () => {
    const source = readSource();

    expect(source).not.toContain("window.location.hash");
    expect(source).not.toContain("hashchange");
    expect(source).not.toContain("window.history");
    expect(source).not.toContain("localStorage");
    expect(source).not.toContain("sessionStorage");
    expect(source).not.toContain("#decl/");
  });

  it("resets and invalidates selection deterministically", () => {
    const source = readSource();

    expect(source).toContain("setListPage(0);");
    expect(source).toContain("setSelectedDeclSelectionKey(null);");
    expect(source).toContain("setDetailRawExpanded(false);");
    expect(source).toContain("setMobileScreenMode(\"list\");");
    expect(source).toContain("const hasSelection = entries.some((entry) => entry.selectionKey === selectedDeclSelectionKey);");
    expect(source).toContain("const hasVisibleSelection = listChunk.pageRows.some((entry) => entry.selectionKey === selectedDeclSelectionKey);");
  });

  it("does not auto-open detail on mount and keeps preselectedCalculationId behavior", () => {
    const source = readSource();

    expect(source).toContain("useState<string | null>(null)");
    expect(source).not.toContain("setSelectedDeclSelectionKey(entries[0]");
    expect(source).not.toContain("setSelectedDeclSelectionKey(filteredEntries[0]");
    expect(source).not.toContain("setSelectedDeclSelectionKey(records[0]");
    expect(source).toContain("if (preselectedCalculationId == null) {");
    expect(source).toContain("setSelectedCalculationId(preselectedCalculationId);");
  });
});
