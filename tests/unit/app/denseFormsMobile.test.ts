import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const GOVERNANCE_RECORDER_PATH = resolve(
  __dirname,
  "../../../src/app/components/GovernanceRecorder.tsx",
);

const EDR_FORM_PATH = resolve(
  __dirname,
  "../../../src/app/components/EDRForm.tsx",
);

const FORBIDDEN_TERMS = [
  "compliant",
  "verified",
  "validated",
  "audit-ready",
  "risk",
  "optimize",
  "recommendation",
  "accepted",
  "approved",
];

function readGovernanceSource(): string {
  return readFileSync(GOVERNANCE_RECORDER_PATH, "utf-8");
}

function readEdrFormSource(): string {
  return readFileSync(EDR_FORM_PATH, "utf-8");
}

function findForbiddenTerms(source: string): string[] {
  const found: string[] = [];
  for (const term of FORBIDDEN_TERMS) {
    const regex = new RegExp(`\\b${term}\\b`, "i");
    if (regex.test(source)) {
      found.push(term);
    }
  }
  return found;
}

describe("governance and dense forms mobile layout", () => {
  it("defines governance list/detail route keys for mobile screen separation", () => {
    const source = readGovernanceSource();
    expect(source).toContain("const GOVERNANCE_LIST_ROUTE = \"#governance/list\"");
    expect(source).toContain("const GOVERNANCE_DETAIL_ROUTE_PREFIX = \"#governance/detail/\"");
    expect(source).toContain("const [mobileScreenMode, setMobileScreenMode] = useState<MobileScreenMode>(\"list\")");
  });

  it("stacks governance dense metadata grids to a single mobile column", () => {
    const source = readGovernanceSource();
    expect(source).toContain('className: "gov-form-grid"');
    expect(source).toContain(".gov-form-grid");
    expect(source).toContain("@media (max-width: 767px)");
    expect(source).toContain("grid-template-columns: 1fr !important;");
  });

  it("keeps governance textarea and input containers full-width on mobile", () => {
    const source = readGovernanceSource();
    expect(source).toContain('className: "gov-input"');
    expect(source).toContain('className: "gov-textarea"');
    expect(source).toContain(".gov-input,");
    expect(source).toContain(".gov-textarea");
    expect(source).toContain("width: 100%");
    expect(source).toContain("min-width: 0");
  });

  it("keeps governance confirmation action buttons mobile-tappable", () => {
    const source = readGovernanceSource();
    expect(source).toContain('className: "gov-action-button"');
    expect(source).toContain(".gov-action-button");
    expect(source).toContain("min-height: 42px");
    expect(source).toContain("justify-content: center");
  });

  it("aligns governance blocks to shared gutters on mobile", () => {
    const source = readGovernanceSource();
    expect(source).toContain(".gov-card-wrap");
    expect(source).toContain("padding: 0");
    expect(source).toContain("const CARD_WRAPPER");
    expect(source).toContain("style: { marginBottom: 0 }");
    expect(source).toContain(".gov-summary-row");
    expect(source).toContain("grid-template-columns: 1fr;");
  });

  it("collapses EDR field groups into a single mobile column", () => {
    const source = readEdrFormSource();
    expect(source).toContain("edf-field-grid edf-fields-group");
    expect(source).toContain(".edf-field-grid");
    expect(source).toContain("@media (max-width: 767px)");
    expect(source).toContain("grid-template-columns: 1fr");
  });

  it("keeps EDR action controls visible and tappable on mobile", () => {
    const source = readEdrFormSource();
    expect(source).toContain("edf-action-select");
    expect(source).toContain("edf-action-button");
    expect(source).toContain(".edf-button-row button");
    expect(source).toContain("width: 100%");
    expect(source).toContain("min-height: 42px");
  });

  it("does not introduce horizontal overflow-hiding shortcuts", () => {
    const governanceSource = readGovernanceSource();
    const edrSource = readEdrFormSource();

    expect(governanceSource).not.toContain('overflowX: "hidden"');
    expect(governanceSource).not.toContain("overflow-x: hidden");
    expect(edrSource).not.toContain('overflowX: "hidden"');
    expect(edrSource).not.toContain("overflow-x: hidden");
  });

  it("contains no prohibited language in mobile updates", () => {
    const governanceFound = findForbiddenTerms(readGovernanceSource());
    const edrFound = findForbiddenTerms(readEdrFormSource());
    expect(governanceFound).toEqual([]);
    expect(edrFound).toEqual([]);
  });
});
