import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SOURCE_PATH = resolve(__dirname, "../../../src/app/components/EDRViewer.tsx");

function readSource(): string {
  return readFileSync(SOURCE_PATH, "utf-8");
}

describe("EDR overflow governance", () => {
  it("uses token wrapping strategy without break-all", () => {
    const source = readSource();

    expect(source).toContain("overflowWrap: \"anywhere\"");
    expect(source).toContain("wordBreak: \"normal\" as const");
    expect(source).toContain("whiteSpace: \"pre-wrap\" as const");
    expect(source).not.toContain("break-all");
  });

  it("does not introduce overflow masking shortcuts", () => {
    const source = readSource();

    expect(source).not.toContain('overflowX: "hidden"');
    expect(source).not.toContain('overflowY: "hidden"');
    expect(source).not.toContain("overflow-x: hidden");
    expect(source).not.toContain("overflow-y: hidden");
  });

  it("keeps mobile layout path and stacked summary metadata", () => {
    const source = readSource();

    expect(source).toContain("@media (max-width: 767px)");
    expect(source).toContain("const SUMMARY_META_MOBILE");
    expect(source).toContain("gridTemplateColumns: \"1fr\"");
    expect(source).toContain("renderChunkControls(\"edr-list\", listChunkSize, isMobileViewport, handleChunkSizeChange)");
    expect(source).toContain("width: \"100%\"");
    expect(source).toContain("flex: \"1 1 0\"");
  });

  it("keeps heading and metadata in a non-fragmenting mobile layout contract", () => {
    const source = readSource();

    expect(source).toContain("gridTemplateColumns: \"var(--edr-head-columns, minmax(0, 1fr) auto)\"");
    expect(source).toContain("--edr-head-columns: 1fr;");
    expect(source).toContain("overflowWrap: \"normal\"");
    expect(source).toContain("wordBreak: \"normal\" as const");
  });

  it("enforces narrow mobile detail single-column density contract", () => {
    const source = readSource();

    expect(source).toContain("const NARROW_MOBILE_MAX_WIDTH = 479;");
    expect(source).toContain("const DETAIL_GRID_NARROW");
    expect(source).toContain("gridTemplateColumns: \"1fr\"");
    expect(source).toContain("edr-detail-grid edr-detail-grid-mobile-single-column");
    expect(source).toContain("const isNarrowMobileDetailLayout = isNarrowMobileViewport && !isSplitView;");
    expect(source).toContain("className: \"edr-detail-actions\"");
  });
});
