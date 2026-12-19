import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SOURCE_PATH = resolve(__dirname, "../../../src/app/components/AuditPackageViewer.tsx");

function readSource(): string {
  return readFileSync(SOURCE_PATH, "utf-8");
}

describe("AuditPackageViewer dense list navigation", () => {
  it("implements local governance and package search surfaces", () => {
    const source = readSource();

    expect(source).toContain("LOCAL GOVERNANCE SEARCH");
    expect(source).toContain("LOCAL PACKAGE SEARCH");
    expect(source).toContain("LOCAL ARTIFACT SEARCH");
    expect(source).toContain("includesQuery(");
  });

  it("implements deterministic local chunk controls", () => {
    const source = readSource();

    expect(source).toContain("const CHUNK_OPTIONS = [10, 25, 50] as const");
    expect(source).toContain("function resolveChunk<T>");
    expect(source).toContain("renderChunkControls(");
    expect(source).toContain("packages/chunk");
    expect(source).toContain("artifact/chunk");
  });

  it("keeps section index and governance section controls", () => {
    const source = readSource();

    expect(source).toContain("const sectionIndex = React.createElement(\"nav\"");
    expect(source).toContain("href: \"#audit-generate-section\"");
    expect(source).toContain("href: \"#audit-governance-selection\"");
    expect(source).toContain("href: \"#audit-package-list\"");
    expect(source).toContain("toggleSection(");
    expect(source).toContain("const GOVERNANCE_SECTIONS_COLLAPSED_BY_DEFAULT = new Set<string>([\"decisions\", \"auths\", \"overrides\"])");
  });

  it("uses master/detail list and detail surfaces instead of inline package detail cards", () => {
    const source = readSource();

    expect(source).toContain("const AUDIT_LIST_ROUTE = \"#audit/list\"");
    expect(source).toContain("const AUDIT_DETAIL_ROUTE_PREFIX = \"#audit/detail/\"");
    expect(source).toContain("const MASTER_DETAIL_SPLIT");
    expect(source).toContain("const packageListSurface = React.createElement(\"div\", {");
    expect(source).toContain("id: \"audit-list-surface\"");
    expect(source).toContain("const packageDetailSurface = selectedPackageRecord");
    expect(source).toContain("id: \"audit-detail-surface\"");
    expect(source).not.toContain("const PACKAGE_CARD_REGION");
    expect(source).not.toContain("packageExpanded && React.createElement(React.Fragment");
  });

  it("uses deterministic presentational selection keys to avoid duplicate-id row collisions", () => {
    const source = readSource();

    expect(source).toContain("function buildPackageSelectionKey(");
    expect(source).toContain("const [selectedPackageSelectionKey, setSelectedPackageSelectionKey] = useState<string | null>(null)");
    expect(source).toContain("const isActive = selectedPackageSelectionKey === packageSelectionKey;");
    expect(source).toContain("\"data-package-selection-key\": packageSelectionKey");
    expect(source).toContain("const selectedPackageRecordByKey = selectedPackageSelectionKey");
  });

  it("adds deterministic display-label disambiguation while preserving source id values", () => {
    const source = readSource();

    expect(source).toContain("function buildDeterministicDisplayLabel(input:");
    expect(source).toContain("function compactIdentifier(value: string)");
    expect(source).toContain("function extractDateLabel(value: string)");
    expect(source).toContain("function extractHashLabel(value: string)");
    expect(source).toContain("return React.createElement(\"option\", { key: i, value: filingId }, label);");
    expect(source).toContain("`RAW package_id ${packageId}`");
    expect(source).toContain("Selected ${selectedPackageDisplayLabel}");
    expect(source).toContain("parts.push(`${entryPrefix} ${entryOrdinal}`);");
  });

  it("keeps selected id fields as canonical source ids and route semantics unchanged", () => {
    const source = readSource();

    expect(source).toContain("const [selectedFilingId, setSelectedFilingId] = useState(\"\")");
    expect(source).toContain("value: selectedFilingId");
    expect(source).toContain("setSelectedFilingId(e.target.value)");
    expect(source).toContain("setSelectedPackageId(nextPackageId);");
    expect(source).toContain("setAuditRouteHash(buildAuditDetailRoute(nextPackageId));");
    expect(source).toContain("const AUDIT_DETAIL_ROUTE_PREFIX = \"#audit/detail/\"");
  });

  it("keeps IDs visible and avoids horizontal overflow shortcuts", () => {
    const source = readSource();

    expect(source).toContain("overflowWrap: \"anywhere\"");
    expect(source).toContain("wordBreak: \"break-word\"");
    expect(source).toContain("tableLayout: \"fixed\"");
    expect(source).toContain("textOverflow: \"ellipsis\"");
    expect(source).toContain("whiteSpace: \"nowrap\" as const");
    expect(source).not.toContain("overflowX: \"hidden\"");
    expect(source).not.toContain("overflow-x: hidden");
  });

  it("renders stacked trace cards for mobile detail without one-character fragmentation", () => {
    const source = readSource();

    expect(source).toContain("const useMobileDetailTraceCards = isMobileViewport && !isSplitView;");
    expect(source).toContain("\"data-trace-layout\": \"stacked-cards\"");
    expect(source).toContain("overflowWrap: \"break-word\"");
    expect(source).toContain("wordBreak: \"break-word\" as const");
    expect(source).toContain(": React.createElement(\"table\", { style: TABLE, className: \"audit-table\" }");
  });
});
