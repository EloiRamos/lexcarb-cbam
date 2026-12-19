import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SOURCE_PATH = resolve(__dirname, "../../../src/app/components/FilingOutputViewer.tsx");

function readSource(): string {
  return readFileSync(SOURCE_PATH, "utf-8");
}

describe("Filing visual-aligned master/detail", () => {
  it("renders dense master surface and single detail surface ids", () => {
    const source = readSource();

    expect(source).toContain('id: "filing-master-surface"');
    expect(source).toContain('id: "filing-detail-surface"');
    expect(source).toContain("const navigationSurface = isSplitView");
    expect(source).toContain("const SUMMARY_ROW");
    expect(source).toContain("const SUMMARY_ROW_ACTIVE");
  });

  it("uses explicit row action and active-row treatment", () => {
    const source = readSource();

    expect(source).toContain('"data-filing-selection-key": entry.selectionKey');
    expect(source).toContain('"data-filing-trigger-key": entry.selectionKey');
    expect(source).toContain('"Inspect"');
    expect(source).toContain("const isActive = selectedFilingSelectionKey === entry.selectionKey;");
  });

  it("renders required detail fields and computation sections", () => {
    const source = readSource();

    expect(source).toContain("const DETAIL_FIELD_ORDER = [");
    expect(source).toContain('"filing_id"');
    expect(source).toContain('"created_at"');
    expect(source).toContain('"declaration_id"');
    expect(source).toContain('"calculation_run_id"');
    expect(source).toContain('"eu_reference_dataset_id"');
    expect(source).toContain('"integrity_hash"');
    expect(source).toContain('"Total Emissions"');
    expect(source).toContain('"Computation Lineage"');
    expect(source).toContain('"Input Breakdown"');
    expect(source).toContain('"Integrity Data"');
    expect(source).toContain('`RAW filing_id ${selectedEntry.filingId}`');
    expect(source).toContain('className: "fov-lineage-mobile-stack"');
    expect(source).toContain('className: "fov-lineage-mobile-token"');
  });

  it("keeps generation section behavior and action text", () => {
    const source = readSource();

    expect(source).toContain('title: "GENERATE FILING OUTPUT"');
    expect(source).toContain('"SOURCE DECLARATION"');
    expect(source).toContain('"filing_id"');
    expect(source).toContain('"created_at"');
    expect(source).toContain('"reporting_period_start"');
    expect(source).toContain('"eu_reference_dataset_id"');
    expect(source).toContain('"Generate Filing Output"');
    expect(source).toContain("const handleGenerateFiling = useCallback(async () => {");
  });

  it("keeps raw payload detail-only with collapsed default toggle path", () => {
    const source = readSource();

    expect(source).toContain("detailRawExpanded ? \"Hide Raw\" : \"Show Raw\"");
    expect(source).toContain('detailRawExpanded && React.createElement("pre", { style: PRE, "data-filing-raw-payload": "true" }');
    expect(source).not.toContain("data-filing-list-raw-payload");
  });

  it("keeps mobile local list/detail transition and explicit back", () => {
    const source = readSource();

    expect(source).toContain('type MobileScreenMode = "list" | "detail";');
    expect(source).toContain('mobileScreenMode === "detail" && selectedEntry');
    expect(source).toContain('"Back to List"');
  });
});
