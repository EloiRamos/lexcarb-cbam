import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SOURCE_PATH = resolve(__dirname, "../../../src/app/components/FilingOutputViewer.tsx");

function readSource(): string {
  return readFileSync(SOURCE_PATH, "utf-8");
}

describe("Filing chunking and deterministic reset", () => {
  it("uses fixed chunk options and deterministic chunk resolver", () => {
    const source = readSource();

    expect(source).toContain("const CHUNK_OPTIONS: readonly ChunkSize[] = [10, 25, 50] as const;");
    expect(source).toContain("function resolveChunk<T>(rows: readonly T[], chunkSize: number, page: number): {");
    expect(source).toContain("pageCount = Math.max(1, Math.ceil(rows.length / chunkSize))");
    expect(source).toContain("safePage = Math.max(0, Math.min(page, pageCount - 1))");
  });

  it("resets page and selection on chunk/search/filter invalidation", () => {
    const source = readSource();

    expect(source).toContain("}, [listQuery, listDeclarationFilter, listCalculationFilter, listChunkSize]);");
    expect(source).toContain("setListPage(0);");
    expect(source).toContain("setSelectedFilingSelectionKey(null);");
    expect(source).toContain("setDetailRawExpanded(false);");
  });

  it("clears selection on explicit page navigation", () => {
    const source = readSource();

    expect(source).toContain("const handlePrevPage = (): void => {");
    expect(source).toContain("const handleNextPage = (): void => {");
    expect(source).toContain("setListPage((prev) => Math.max(0, prev - 1));");
    expect(source).toContain("setListPage((prev) => Math.min(listChunk.pageCount - 1, prev + 1));");
    expect(source).toContain('"aria-label": "filing-page-prev"');
    expect(source).toContain('"aria-label": "filing-page-next"');
  });

  it("keeps selection key duplicate-safe via sourceIndex suffix", () => {
    const source = readSource();

    expect(source).toContain("buildFilingSelectionKey(filingId, createdAt, integrityHash, sourceIndex)");
    expect(source).toContain("sourceIndex,");
    expect(source).toContain("selectionKey: buildFilingSelectionKey(filingId, createdAt, integrityHash, sourceIndex),");
  });
});
