import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SOURCE_PATH = resolve(__dirname, "../../../src/app/components/EDRViewer.tsx");

function readSource(): string {
  return readFileSync(SOURCE_PATH, "utf-8");
}

describe("EDR visual-aligned master/detail", () => {
  it("renders dense master surface and single detail surface ids", () => {
    const source = readSource();

    expect(source).toContain("id: \"edr-master-surface\"");
    expect(source).toContain("id: \"edr-detail-surface\"");
    expect(source).toContain("const navigationSurface = isSplitView");
    expect(source).toContain("const SUMMARY_ROW");
    expect(source).toContain("const SUMMARY_ROW_ACTIVE");
  });

  it("uses explicit row action and active-row treatment", () => {
    const source = readSource();

    expect(source).toContain("\"data-edr-selection-key\": entry.selectionKey");
    expect(source).toContain("\"data-edr-trigger-key\": entry.selectionKey");
    expect(source).toContain("\"Inspect\"");
    expect(source).toContain("const isActive = selectedEdrSelectionKey === entry.selectionKey;");
  });

  it("keeps JSON inspection in detail-only toggle path", () => {
    const source = readSource();

    expect(source).toContain("detailRawExpanded ? \"Hide Raw\" : \"Show Raw\"");
    expect(source).toContain("detailRawExpanded && React.createElement(\"pre\"");
    expect(source).not.toContain("View JSON");
  });

  it("keeps mobile local list/detail transition and explicit back", () => {
    const source = readSource();

    expect(source).toContain("type MobileScreenMode = \"list\" | \"detail\";");
    expect(source).toContain("mobileScreenMode === \"detail\" && selectedEntry");
    expect(source).toContain("\"Back to List\"");
  });

  it("keeps deterministic canonical visibility in rows and detail", () => {
    const source = readSource();

    expect(source).toContain("`RAW record_id ${entry.recordId}`");
    expect(source).toContain("`RAW record_id ${selectedEntry.recordId}`");
    expect(source).toContain("const DETAIL_FIELD_ORDER = [");
  });

  it("uses reduced mobile row density and full-width inspect action", () => {
    const source = readSource();

    expect(source).toContain("const summaryMetaRows = isMobileViewport");
    expect(source).toContain("`Value ${String(entry.record[\"declared_value\"] ?? \"\")} ${String(entry.record[\"declared_unit\"] ?? \"\")}`");
    expect(source).toContain("`Timestamp ${entry.declarationTimestamp}`");
    expect(source).toContain("`Source ${entry.sourceType || \"\"}`");
    expect(source).toContain("{ ...SMALL_BTN, width: \"100%\", minHeight: \"38px\", marginTop: spacing[1] }");
  });

  it("keeps <480px detail density hierarchy and stacked actions", () => {
    const source = readSource();

    expect(source).toContain("const MOBILE_DETAIL_PRIORITY_FIELDS = [");
    expect(source).toContain("\"declared_value\"");
    expect(source).toContain("\"declared_unit\"");
    expect(source).toContain("\"declaration_timestamp\"");
    expect(source).toContain("\"declared_source_type\"");
    expect(source).toContain("const DETAIL_GROUP_PRIMARY");
    expect(source).toContain("const DETAIL_GROUP_SECONDARY");
    expect(source).toContain("flexDirection: \"column\"");
    expect(source).toContain("{ ...BTN, width: \"100%\", minHeight: \"38px\" }");
  });
});
