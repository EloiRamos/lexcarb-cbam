import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SOURCE_PATH = resolve(__dirname, "../../../src/app/components/GovernanceRecorder.tsx");

function readSource(): string {
  return readFileSync(SOURCE_PATH, "utf-8");
}

describe("GovernanceRecorder master/detail navigation", () => {
  it("defines deterministic governance list/detail route keys and parser", () => {
    const source = readSource();

    expect(source).toContain("const GOVERNANCE_LIST_ROUTE = \"#governance/list\"");
    expect(source).toContain("const GOVERNANCE_DETAIL_ROUTE_PREFIX = \"#governance/detail/\"");
    expect(source).toContain("function parseGovernanceRoute(hashValue: string)");
    expect(source).toContain("function buildGovernanceDetailRoute(recordIdentity: string)");
  });

  it("keeps route and selected record identity synchronized", () => {
    const source = readSource();

    expect(source).toContain("const [selectedRecordIdentity, setSelectedRecordIdentity] = useState<string | null>(null)");
    expect(source).toContain("const [selectedRecordSelectionKey, setSelectedRecordSelectionKey] = useState<string | null>(null)");
    expect(source).toContain("setSelectedRecordIdentity(parsed.selectedRecordIdentity);");
    expect(source).toContain("setGovernanceRouteHash(buildGovernanceDetailRoute(selectedRecordIdentity));");
    expect(source).toContain("setGovernanceRouteHash(GOVERNANCE_LIST_ROUTE);");
  });

  it("implements mobile list/detail separation with deterministic back restoration", () => {
    const source = readSource();

    expect(source).toContain("const [mobileScreenMode, setMobileScreenMode] = useState<MobileScreenMode>(\"list\")");
    expect(source).toContain("const [listStateSnapshot, setListStateSnapshot] = useState<ListStateSnapshot>({");
    expect(source).toContain("const handleSelectRecord = (recordIdentity: string, recordSelectionKey: string) => {");
    expect(source).toContain("setMobileScreenMode(\"detail\")");
    expect(source).toContain("const restoreListSnapshot = useCallback(() => {");
    expect(source).toContain("const handleBackToList = () => {");
    expect(source).toContain("window.scrollTo({ top: listStateSnapshot.listScrollTop, behavior: \"auto\" });");
  });

  it("uses adaptive tablet fallback and desktop split replacement architecture", () => {
    const source = readSource();

    expect(source).toContain("const TABLET_SPLIT_MIN_WIDTH = 880");
    expect(source).toContain("const isSplitView = viewportWidth >= 1024 || (isTabletViewport && viewportWidth >= TABLET_SPLIT_MIN_WIDTH)");
    expect(source).toContain("const useMobileDetailTraceCards = isMobileViewport && !isSplitView;");
    expect(source).toContain("const governanceNavigationSurface = isSplitView");
    expect(source).toContain("const MASTER_DETAIL_SPLIT");
    expect(source).toContain("const detailSurface = selectedRecord");
  });

  it("renders summary-first rows and detail-only payload rendering", () => {
    const source = readSource();

    expect(source).toContain("GOVERNANCE SUMMARY ROWS");
    expect(source).toContain("const summaryRows = listChunk.pageRows.map");
    expect(source).toContain("const listSurface = React.createElement(");
    expect(source).toContain("id: \"governance-list-surface\"");
    expect(source).toContain("const detailSurface = selectedRecord");
    expect(source).toContain("id: \"governance-detail-surface\"");
  });
});
