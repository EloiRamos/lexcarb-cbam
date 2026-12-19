import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SOURCE_PATH = resolve(__dirname, "../../../src/app/components/AuditPackageViewer.tsx");

function readSource(): string {
  return readFileSync(SOURCE_PATH, "utf-8");
}

describe("local filtering determinism", () => {
  it("keeps filtering local to already loaded arrays", () => {
    const source = readSource();

    expect(source).toContain("const filteredDecisions = allDecisions.filter");
    expect(source).toContain("const filteredAuths = allAuths.filter");
    expect(source).toContain("const filteredOverrides = allOverrides.filter");
    expect(source).toContain("const filteredRecords = records.filter");
    expect(source).toContain("const buildArtifactRows = (record: Record<string, unknown>) => {");
    expect(source).toContain("return includesQuery(");
  });

  it("keeps generation payload semantics unchanged", () => {
    const source = readSource();

    expect(source).toContain("const selectedDecisions = allDecisions.filter");
    expect(source).toContain("const selectedAuthRecords = allAuths.filter");
    expect(source).toContain("const selectedOverrideRecords = allOverrides.filter");
    expect(source).toContain("await api.generateAuditPackage({");
    expect(source).toContain("decision_log_entries: selectedDecisions");
    expect(source).toContain("authorization_records: selectedAuthRecords");
    expect(source).toContain("override_justifications: selectedOverrideRecords");
  });

  it("does not introduce source-array mutation primitives", () => {
    const source = readSource();

    expect(source).not.toContain("allDecisions.push(");
    expect(source).not.toContain("allAuths.push(");
    expect(source).not.toContain("allOverrides.push(");
    expect(source).not.toContain("records.push(");
    expect(source).not.toContain(".splice(");
    expect(source).not.toContain(".reverse(");
    expect(source).not.toContain(".sort(");
  });

  it("keeps traceability id fields immutable in UI logic", () => {
    const source = readSource();

    expect(source).not.toContain("record[\"filing_output_id\"] =");
    expect(source).not.toContain("record[\"calculation_run_id\"] =");
    expect(source).not.toContain("record[\"package_id\"] =");
    expect(source).not.toContain("selectedFiling[\"filing_id\"] =");
  });
});
