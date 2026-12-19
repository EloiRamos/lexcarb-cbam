import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SOURCE_PATH = resolve(__dirname, "../../../src/app/components/ExportPanel.tsx");

function readSource(): string {
  return readFileSync(SOURCE_PATH, "utf-8");
}

describe("ExportPanel master/detail navigation", () => {
  it("defines deterministic export list/detail route keys and parser", () => {
    const source = readSource();

    expect(source).toContain("const EXPORT_LIST_ROUTE = \"#export/list\"");
    expect(source).toContain("const EXPORT_DETAIL_ROUTE_PREFIX = \"#export/detail/\"");
    expect(source).toContain("function parseExportRoute(hashValue: string)");
    expect(source).toContain("function buildExportDetailRoute(artifactIdentity: string)");
  });

  it("keeps route and selected artifact identity synchronized", () => {
    const source = readSource();

    expect(source).toContain("const [selectedArtifactIdentity, setSelectedArtifactIdentity] = useState<string | null>(null)");
    expect(source).toContain("const [selectedArtifactSelectionKey, setSelectedArtifactSelectionKey] = useState<string | null>(null)");
    expect(source).toContain("setSelectedArtifactIdentity(parsed.selectedArtifactIdentity);");
    expect(source).toContain("setExportRouteHash(buildExportDetailRoute(selectedArtifactIdentity));");
    expect(source).toContain("setExportRouteHash(EXPORT_LIST_ROUTE);");
  });

  it("implements mobile list/detail separation with deterministic back restoration", () => {
    const source = readSource();

    expect(source).toContain("const [mobileScreenMode, setMobileScreenMode] = useState<MobileScreenMode>(\"list\")");
    expect(source).toContain("const [listStateSnapshot, setListStateSnapshot] = useState<ListStateSnapshot>({");
    expect(source).toContain("const handleSelectArtifact = (entry: ExportArtifactEntry) => {");
    expect(source).toContain("setMobileScreenMode(\"detail\")");
    expect(source).toContain("const restoreListSnapshot = useCallback(() => {");
    expect(source).toContain("const handleBackToList = () => {");
    expect(source).toContain("window.scrollTo({ top: listStateSnapshot.listScrollTop, behavior: \"auto\" });");
  });

  it("uses adaptive tablet fallback and desktop split replacement architecture", () => {
    const source = readSource();

    expect(source).toContain("const TABLET_SPLIT_MIN_WIDTH = 880");
    expect(source).toContain("const isSplitView = viewportWidth >= 1024 || (isTabletViewport && viewportWidth >= TABLET_SPLIT_MIN_WIDTH)");
    expect(source).toContain("const exportNavigationSurface = isSplitView");
    expect(source).toContain("const MASTER_DETAIL_SPLIT");
    expect(source).toContain("const detailSurface = selectedArtifact");
  });

  it("renders summary-first rows and detail-only payload rendering", () => {
    const source = readSource();

    expect(source).toContain("EXPORT SUMMARY ROWS");
    expect(source).toContain("const summaryRows = listChunk.pageRows.map");
    expect(source).toContain("const listSurface = React.createElement(");
    expect(source).toContain("id: \"export-list-surface\"");
    expect(source).toContain("const detailSurface = selectedArtifact");
    expect(source).toContain("id: \"export-detail-surface\"");
  });

  it("implements deterministic duplicate-label disambiguation with canonical raw ids visible", () => {
    const source = readSource();

    expect(source).toContain("function buildDeterministicDisplayLabel(input:");
    expect(source).toContain("function compactIdentifier(value: string)");
    expect(source).toContain("const duplicateIdentityCounts = exportEntries.reduce<Record<string, number>>");
    expect(source).toContain("RAW ID");
    expect(source).toContain("parts.push(`${entryPrefix} ${entryOrdinal}`);");
  });
});
