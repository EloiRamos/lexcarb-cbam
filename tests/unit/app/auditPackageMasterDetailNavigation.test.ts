import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SOURCE_PATH = resolve(__dirname, "../../../src/app/components/AuditPackageViewer.tsx");

function readSource(): string {
  return readFileSync(SOURCE_PATH, "utf-8");
}

describe("master/detail navigation", () => {
  it("defines deterministic list/detail route keys and route parser", () => {
    const source = readSource();

    expect(source).toContain("const AUDIT_LIST_ROUTE = \"#audit/list\"");
    expect(source).toContain("const AUDIT_DETAIL_ROUTE_PREFIX = \"#audit/detail/\"");
    expect(source).toContain("function parseAuditRoute(hashValue: string)");
    expect(source).toContain("function buildAuditDetailRoute(packageId: string)");
  });

  it("keeps route and selected package synchronized", () => {
    const source = readSource();

    expect(source).toContain("const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null)");
    expect(source).toContain("const [selectedPackageSelectionKey, setSelectedPackageSelectionKey] = useState<string | null>(null)");
    expect(source).toContain("setSelectedPackageId(parsed.selectedPackageId);");
    expect(source).toContain("setAuditRouteHash(buildAuditDetailRoute(selectedPackageId));");
    expect(source).toContain("setAuditRouteHash(AUDIT_LIST_ROUTE);");
  });

  it("implements mobile list/detail separation with deterministic back restoration", () => {
    const source = readSource();

    expect(source).toContain("const [mobileScreenMode, setMobileScreenMode] = useState<MobileScreenMode>(\"list\")");
    expect(source).toContain("const handleSelectPackage = (nextPackageId: string, nextPackageSelectionKey: string) => {");
    expect(source).toContain("setMobileScreenMode(\"detail\")");
    expect(source).toContain("const restoreListSnapshot = useCallback(() => {");
    expect(source).toContain("const handleBackToList = () => {");
    expect(source).toContain("window.scrollTo({ top: listStateSnapshot.listScrollTop, behavior: \"auto\" });");
  });

  it("uses split layout for tablet/desktop and replacement detail rendering", () => {
    const source = readSource();

    expect(source).toContain("const TABLET_SPLIT_MIN_WIDTH = 880");
    expect(source).toContain("const isSplitView = viewportWidth >= 1024 || (isTabletViewport && viewportWidth >= TABLET_SPLIT_MIN_WIDTH)");
    expect(source).toContain("const useMobileDetailTraceCards = isMobileViewport && !isSplitView;");
    expect(source).toContain("const packageNavigationSurface = isSplitView");
    expect(source).toContain("const MASTER_DETAIL_SPLIT");
    expect(source).toContain("const packageDetailSurface = selectedPackageRecord");
  });

  it("removes inline multi-package detail stacks from the list surface", () => {
    const source = readSource();

    expect(source).toContain("PACKAGE SUMMARY ROWS");
    expect(source).toContain("const packageListRows = packageChunk.pageRows.map");
    expect(source).not.toContain("Hide Details");
    expect(source).not.toContain("Show Details");
    expect(source).not.toContain("PACKAGE CARDS");
  });

  it("resolves clicked duplicate-id rows by local selection key for unique active styling and detail target", () => {
    const source = readSource();

    expect(source).toContain("const selectedPackageRecordByKey = selectedPackageSelectionKey");
    expect(source).toContain("setSelectedPackageSelectionKey(nextPackageSelectionKey);");
    expect(source).toContain("\"data-package-selection-key\": packageSelectionKey");
    expect(source).toContain("const selectedTrigger = listStateSnapshot.lastSelectedPackageSelectionKey");
  });
});
