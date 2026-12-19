import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SOURCE_PATH = resolve(__dirname, "../../../src/app/components/DeclarationViewer.tsx");

function readSource(): string {
  return readFileSync(SOURCE_PATH, "utf-8");
}

describe("Declaration visual-aligned master/detail", () => {
  it("renders dense master surface and single detail surface ids", () => {
    const source = readSource();

    expect(source).toContain('id: "decl-master-surface"');
    expect(source).toContain('id: "decl-detail-surface"');
    expect(source).toContain("const navigationSurface = isSplitView");
    expect(source).toContain("const SUMMARY_ROW");
    expect(source).toContain("const SUMMARY_ROW_ACTIVE");
  });

  it("uses explicit row action and active-row treatment", () => {
    const source = readSource();

    expect(source).toContain('"data-decl-selection-key": entry.selectionKey');
    expect(source).toContain('"data-decl-trigger-key": entry.selectionKey');
    expect(source).toContain('"Inspect"');
    expect(source).toContain("const isActive = selectedDeclSelectionKey === entry.selectionKey;");
  });

  it("renders required detail sections and canonical ids", () => {
    const source = readSource();

    expect(source).toContain("`RAW declaration_id ${entry.declarationId}`");
    expect(source).toContain("`RAW declaration_id ${selectedEntry.declarationId}`");
    expect(source).toContain('"Methodology Summary"');
    expect(source).toContain('"Assumptions Summary"');
    expect(source).toContain('"Declared Inputs"');
    expect(source).toContain('"Aggregated Values"');
  });

  it("keeps generation section behavior and action text", () => {
    const source = readSource();

    expect(source).toContain('title: "GENERATE DECLARATION"');
    expect(source).toContain('"SOURCE CALCULATION"');
    expect(source).toContain('"declaration_id"');
    expect(source).toContain('"methodology_summary"');
    expect(source).toContain('"ASSUMPTIONS SUMMARY"');
    expect(source).toContain('"Generate Declaration"');
    expect(source).toContain("const handleGenerateDeclaration = useCallback(async () => {");
  });

  it("keeps raw payload detail-only with collapsed default toggle path", () => {
    const source = readSource();

    expect(source).toContain("detailRawExpanded ? \"Hide Raw\" : \"Show Raw\"");
    expect(source).toContain('detailRawExpanded && React.createElement("pre", { style: PRE, "data-decl-raw-payload": "true" }');
    expect(source).not.toContain("data-decl-list-raw-payload");
  });

  it("keeps mobile local list/detail transition and explicit back", () => {
    const source = readSource();

    expect(source).toContain('type MobileScreenMode = "list" | "detail";');
    expect(source).toContain('mobileScreenMode === "detail" && selectedEntry');
    expect(source).toContain('"Back to List"');
  });
});
