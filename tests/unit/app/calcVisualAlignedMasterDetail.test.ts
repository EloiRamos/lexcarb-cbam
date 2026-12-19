import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SOURCE_PATH = resolve(__dirname, "../../../src/app/components/CalculationRunViewer.tsx");

function readSource(): string {
  return readFileSync(SOURCE_PATH, "utf-8");
}

describe("Calculation visual-aligned master/detail", () => {
  it("renders dense master surface and single detail surface ids", () => {
    const source = readSource();

    expect(source).toContain("id: \"calc-master-surface\"");
    expect(source).toContain("id: \"calc-detail-surface\"");
    expect(source).toContain("const navigationSurface = isSplitView");
    expect(source).toContain("const SUMMARY_ROW");
    expect(source).toContain("const SUMMARY_ROW_ACTIVE");
  });

  it("uses explicit row action and active-row treatment", () => {
    const source = readSource();

    expect(source).toContain('"data-calc-selection-key": entry.selectionKey');
    expect(source).toContain('"data-calc-trigger-key": entry.selectionKey');
    expect(source).toContain('"Inspect"');
    expect(source).toContain("const isActive = selectedCalcSelectionKey === entry.selectionKey;");
  });

  it("renders required detail sections and canonical ids", () => {
    const source = readSource();

    expect(source).toContain("`RAW calculation_id ${entry.calculationId}`");
    expect(source).toContain("`RAW calculation_id ${selectedEntry.calculationId}`");
    expect(source).toContain('"EDR References"');
    expect(source).toContain('"Input Values"');
    expect(source).toContain('"Arithmetic Steps"');
    expect(source).toContain('"Output Values"');
    expect(source).toContain('"Assumption IDs"');
    expect(source).toContain('"Generate Declaration"');
  });

  it("keeps raw payload detail-only with collapsed default toggle path", () => {
    const source = readSource();

    expect(source).toContain("detailRawExpanded ? \"Hide Raw\" : \"Show Raw\"");
    expect(source).toContain('detailRawExpanded && React.createElement("pre", { style: PRE, "data-calc-raw-payload": "true" }');
    expect(source).not.toContain("View JSON");
  });

  it("keeps mobile local list/detail transition and explicit back", () => {
    const source = readSource();

    expect(source).toContain('type MobileScreenMode = "list" | "detail";');
    expect(source).toContain('mobileScreenMode === "detail" && selectedEntry');
    expect(source).toContain('"Back to List"');
  });
});
