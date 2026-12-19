import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const EXPORT_PANEL_PATH = resolve(
  __dirname,
  "../../../src/app/components/ExportPanel.tsx",
);

function readExportPanelSource(): string {
  return readFileSync(EXPORT_PANEL_PATH, "utf-8");
}

describe("export mobile compact styles", () => {
  it("keeps primary package action prominent with local mobile class", () => {
    const source = readExportPanelSource();
    expect(source).toContain('className: "exp-primary-download"');
    expect(source).toContain("onClick: handleExportZip");
    expect(source).toContain(".exp-primary-download");
    expect(source).toContain("width: 100%");
  });

  it("applies local compact secondary action classes without changing labels", () => {
    const source = readExportPanelSource();
    expect(source).toContain('className: "exp-secondary-action"');
    expect(source).toContain(".exp-secondary-action");
    expect(source).toContain("Filing JSON");
    expect(source).toContain("Audit CSV Package");
    expect(source).toContain("Combined XLSX");
    expect(source).toContain("Combined PDF");
  });

  it("uses predictable action group stacking classes on mobile", () => {
    const source = readExportPanelSource();
    expect(source).toContain('className: "exp-action-row exp-action-group"');
    expect(source).toContain('className: "exp-action-group-label"');
    expect(source).toContain(".exp-action-group");
    expect(source).toContain(".exp-action-group-label");
  });

  it("contains output references with local wrapping classes", () => {
    const source = readExportPanelSource();
    expect(source).toContain('className: "exp-reference-wrap"');
    expect(source).toContain('className: "exp-reference-token"');
    expect(source).toContain(".exp-reference-wrap");
    expect(source).toContain('overflowWrap: "anywhere"');
  });

  it("keeps package file names readable with containment style", () => {
    const source = readExportPanelSource();
    expect(source).toContain("const FILE_ITEM");
    expect(source).toContain('wordBreak: "break-word"');
  });
});
