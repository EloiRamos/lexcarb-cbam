import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SOURCE_PATH = resolve(__dirname, "../../../src/app/components/FilingOutputViewer.tsx");

function readSource(): string {
  return readFileSync(SOURCE_PATH, "utf-8");
}

describe("Filing overflow governance", () => {
  it("uses token wrapping strategy without break-all", () => {
    const source = readSource();

    expect(source).toContain('overflowWrap: "anywhere"');
    expect(source).toContain('wordBreak: "normal" as const');
    expect(source).toContain('whiteSpace: "pre-wrap" as const');
    expect(source).not.toContain("break-all");
  });

  it("does not introduce overflow masking shortcuts", () => {
    const source = readSource();

    expect(source).not.toContain('overflowX: "hidden"');
    expect(source).not.toContain('overflowY: "hidden"');
    expect(source).not.toContain("overflow-x: hidden");
    expect(source).not.toContain("overflow-y: hidden");
  });

  it("keeps mobile layout path, full-width actions, and narrow detail single-column stack", () => {
    const source = readSource();

    expect(source).toContain("@media (max-width: 767px)");
    expect(source).toContain("const SUMMARY_META_MOBILE");
    expect(source).toContain('gridTemplateColumns: "1fr"');
    expect(source).toContain("renderChunkControls(\"filing-list\", listChunkSize, isMobileViewport, handleChunkSizeChange)");
    expect(source).toContain('width: "100%"');
    expect(source).toContain('flex: "1 1 0"');
    expect(source).toContain("const NARROW_MOBILE_MAX_WIDTH = 479;");
    expect(source).toContain("const DETAIL_GRID_NARROW");
    expect(source).toContain("fov-detail-grid fov-detail-grid-mobile-single-column");
    expect(source).toContain("const isNarrowMobileDetailLayout = isNarrowMobileViewport && !isSplitView;");
    expect(source).toContain('className: "fov-detail-actions"');
    expect(source).toContain("fov-breakdown-stack");
    expect(source).toContain("const LINEAGE_MOBILE_TOKEN");
    expect(source).toContain('className: "fov-lineage-mobile-token"');
    expect(source).toContain('display: "block"');
    expect(source).toContain('width: "100%"');
  });
});
