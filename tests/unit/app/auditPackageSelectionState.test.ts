import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SOURCE_PATH = resolve(__dirname, "../../../src/app/components/AuditPackageViewer.tsx");

function readSource(): string {
  return readFileSync(SOURCE_PATH, "utf-8");
}

describe("selection state preservation", () => {
  it("uses Set-based toggles for deterministic selection", () => {
    const source = readSource();

    expect(source).toContain("const [selectedDecisionIds, setSelectedDecisionIds] = useState<Set<string>>(new Set())");
    expect(source).toContain("const [selectedAuthIds, setSelectedAuthIds] = useState<Set<string>>(new Set())");
    expect(source).toContain("const [selectedOverrideIds, setSelectedOverrideIds] = useState<Set<string>>(new Set())");
    expect(source).toContain("const toggleDecision = (id: string)");
    expect(source).toContain("const toggleAuth = (id: string)");
    expect(source).toContain("const toggleOverride = (id: string)");
  });

  it("keeps selection summary bound to selected counts", () => {
    const source = readSource();

    expect(source).toContain("const selectionSummary = `Decision ${selectedDecisionIds.size}/${allDecisions.length}");
    expect(source).toContain("Authorization ${selectedAuthIds.size}/${allAuths.length}");
    expect(source).toContain("Override ${selectedOverrideIds.size}/${allOverrides.length}`");
  });

  it("does not reset selected sets during local navigation state updates", () => {
    const source = readSource();

    expect(source).toContain("useEffect(() => {");
    expect(source).toContain("setDecisionPage(0);");
    expect(source).toContain("setAuthPage(0);");
    expect(source).toContain("setOverridePage(0);");
    expect(source).not.toContain("setSelectedDecisionIds(new Set())\n  }, [governanceQuery");
    expect(source).not.toContain("setSelectedAuthIds(new Set())\n  }, [governanceQuery");
    expect(source).not.toContain("setSelectedOverrideIds(new Set())\n  }, [governanceQuery");
  });

  it("keeps deterministic selected package and list snapshot restoration state", () => {
    const source = readSource();

    expect(source).toContain("const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null)");
    expect(source).toContain("const [selectedPackageSelectionKey, setSelectedPackageSelectionKey] = useState<string | null>(null)");
    expect(source).toContain("const [mobileScreenMode, setMobileScreenMode] = useState<MobileScreenMode>(\"list\")");
    expect(source).toContain("const [listStateSnapshot, setListStateSnapshot] = useState<ListStateSnapshot>({");
    expect(source).toContain("lastSelectedPackageSelectionKey: null,");
    expect(source).toContain("const handleSelectPackage = (nextPackageId: string, nextPackageSelectionKey: string) => {");
    expect(source).toContain("const restoreListSnapshot = useCallback(() => {");
    expect(source).toContain("const handleBackToList = () => {");
    expect(source).toContain("pendingListRestoreRef.current = true;");
  });
});
