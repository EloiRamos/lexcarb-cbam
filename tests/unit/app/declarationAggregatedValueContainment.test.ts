import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const REPO_ROOT = resolve(__dirname, "../../..");
const DECLARATION_VIEWER_PATH = "src/app/components/DeclarationViewer.tsx";
const CALCULATION_VIEWER_PATH = "src/app/components/CalculationRunViewer.tsx";
const FILING_VIEWER_PATH = "src/app/components/FilingOutputViewer.tsx";

const FORBIDDEN_TERMS = [
  "compliant",
  "compliance",
  "validated",
  "validation",
  "advisory",
  "recommendation",
  "scoring",
  "optimize",
];

function readRepoFile(pathValue: string): string {
  return readFileSync(resolve(REPO_ROOT, pathValue), "utf-8");
}

describe("declaration aggregated value containment", () => {
  it("renders calculation numeric outputs as contained record/result mobile blocks", () => {
    const calculation = readRepoFile(CALCULATION_VIEWER_PATH);

    expect(calculation).toContain("const OUTPUT_BLOCK");
    expect(calculation).toContain("const OUTPUT_STACK");
    expect(calculation).toContain("const OUTPUT_GRID");
    expect(calculation).toContain("function parseNumericOutputKey");
    expect(calculation).toContain("const match = key.match(/^record_(.+)_result$/);");
    expect(calculation).toContain('className: "crv-output-block"');
    expect(calculation).toContain('className: "crv-numeric-grid"');
    expect(calculation).toContain('"Record"');
    expect(calculation).toContain("parsed.recordId");
    expect(calculation).toContain("formatDisplayLabel(parsed.resultLabel)");
    expect(calculation).toContain("out.value");
    expect(calculation).toContain(".crv-numeric-grid {");
    expect(calculation).toContain("grid-template-columns: 1fr !important;");
    expect(calculation).toContain("OUTPUT_GRID,");
    expect(calculation).not.toContain('aux: String(r["calculation_id"] ?? "")');
    expect(calculation).not.toContain("formatDisplayLabel(out.key)");
  });

  it("renders filing output view metadata/derived/hash as mobile-contained blocks", () => {
    const filing = readRepoFile(FILING_VIEWER_PATH);

    expect(filing).toContain("const CARD_REF_ROW");
    expect(filing).toContain("const META_BLOCK");
    expect(filing).toContain('className: "fov-card-ref"');
    expect(filing).toContain("Filing Reference");
    expect(filing).toContain('className: "fov-meta-block"');
    expect(filing).toContain('className: "fov-derived-id"');
    expect(filing).toContain('className: "fov-hash-row"');
    expect(filing).toContain('className: "fov-actions"');
    expect(filing).toContain('display: "block"');
    expect(filing).toContain('width: "100%"');
    expect(filing).not.toContain('title: "FILING OUTPUT VIEW",\n            aux:');
  });

  it("renders aggregated values as mobile-contained record/result blocks", () => {
    const declaration = readRepoFile(DECLARATION_VIEWER_PATH);

    expect(declaration).toContain("const AGGREGATED_BLOCK");
    expect(declaration).toContain("const AGGREGATED_STACK");
    expect(declaration).toContain('className: "dvv-aggregated-block"');
    expect(declaration).toContain("function parseAggregatedRecordKey");
    expect(declaration).toContain("const match = key.match(/^record_(.+)_result$/);");
    expect(declaration).toContain('React.createElement("div", { style: LABEL }, "Record")');
    expect(declaration).toContain('React.createElement("div", { style: ID_VALUE }, parsed.recordId)');
    expect(declaration).toContain('React.createElement("div", { style: LABEL }, formatDisplayLabel(parsed.resultLabel))');
    expect(declaration).toContain('React.createElement("div", { style: VALUE }, av.value)');
    expect(declaration).not.toContain("formatDisplayLabel(av.key)");
  });

  it("keeps aggregated IDs wrapped inside dedicated ID value surfaces", () => {
    const declaration = readRepoFile(DECLARATION_VIEWER_PATH);

    expect(declaration).toContain("const ID_VALUE");
    expect(declaration).toContain('overflowWrap: "anywhere"');
    expect(declaration).toContain("wordBreak: \"normal\"");
    expect(declaration).toContain('className: "dvv-grid-2"');
  });

  it("keeps declared values in the declaration viewer", () => {
    const source = readRepoFile(DECLARATION_VIEWER_PATH);
    expect(source).toContain("declared_inputs");
    expect(source).toContain("computed_outputs");
    expect(source).not.toContain("localStorage.setItem");
  });

  it("introduces no prohibited language in declaration viewer code", () => {
    const combined = readRepoFile(DECLARATION_VIEWER_PATH).toLowerCase();
    for (const term of FORBIDDEN_TERMS) {
      expect(combined, `Term must not appear: ${term}`).not.toContain(term);
    }
  });
});
