import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SOURCE_PATH = resolve(__dirname, "../../../src/app/components/GovernanceRecorder.tsx");

function readSource(): string {
  return readFileSync(SOURCE_PATH, "utf-8");
}

describe("GovernanceRecorder overflow governance", () => {
  it("uses mobile trace cards for detail readability and keeps desktop dense table path", () => {
    const source = readSource();

    expect(source).toContain("const useMobileDetailTraceCards = isMobileViewport && !isSplitView;");
    expect(source).toContain("\"data-trace-layout\": \"stacked-cards\"");
    expect(source).toContain("TRACE_CARD_STACK");
    expect(source).toContain("TRACE_CARD_VALUE");
    expect(source).toContain(": React.createElement(\"div\", { style: { overflowX: \"auto\", minWidth: 0 } },");
    expect(source).toContain("className: \"gov-detail-table\"");
  });

  it("keeps wrap/break behavior for dense ids and values", () => {
    const source = readSource();

    expect(source).toContain("overflowWrap: \"anywhere\"");
    expect(source).toContain("wordBreak: \"break-word\" as const");
    expect(source).toContain("overflowWrap: \"break-word\"");
    expect(source).toContain("whiteSpace: \"normal\" as const");
  });

  it("does not introduce overflow-hiding shortcuts", () => {
    const source = readSource();

    expect(source).not.toContain('overflowX: "hidden"');
    expect(source).not.toContain("overflow-x: hidden");
    expect(source).not.toContain('overflowY: "hidden"');
    expect(source).not.toContain("overflow-y: hidden");
  });

  it("captures deterministic mobile restoration state for query/filter/chunk/page/scroll", () => {
    const source = readSource();

    expect(source).toContain("type ListStateSnapshot = {");
    expect(source).toContain("readonly listQuery: string;");
    expect(source).toContain("readonly listCategoryFilter: GovernanceFilter;");
    expect(source).toContain("readonly listChunkSize: number;");
    expect(source).toContain("readonly listPage: number;");
    expect(source).toContain("readonly listScrollTop: number;");
    expect(source).toContain("readonly lastSelectedRecordSelectionKey: string | null;");
    expect(source).toContain("pendingListRestoreRef.current = true;");
  });
});
