import { describe, it, expect } from "vitest";
import {
  exportFilingOutputHtml,
  exportAuditPackageHtml,
  exportCombinedHtml,
} from "../../../src/export/exportHtml.js";
import { FilingOutput } from "../../../src/entities/FilingOutput.js";
import { AuditEvidencePackage } from "../../../src/entities/AuditEvidencePackage.js";
import { DecisionLogEntry } from "../../../src/entities/DecisionLogEntry.js";
import { AuthorizationRecord } from "../../../src/entities/AuthorizationRecord.js";
import { OverrideJustificationRecord } from "../../../src/entities/OverrideJustificationRecord.js";

function makeFilingOutput(): FilingOutput {
  return new FilingOutput({
    filing_id: "FO-001" as `FO-${string}`,
    declaration_id: "PD-001",
    reporting_period_start: "2025-01-01",
    reporting_period_end: "2025-12-31",
    calculation_run_id: "CR-001",
    computed_values: { total_emissions: "1850.0000 kgCO2e" },
    eu_reference_dataset_id: "EU-CBAM-Annex-I",
    eu_reference_as_of_date: "2025-01-01",
    created_at: "2025-06-15T12:00:00Z",
    integrity_hash: "a".repeat(64),
    supersedes_record_id: null,
    superseded_at: null,
  });
}

function makeFilingOutputWithSpecialChars(): FilingOutput {
  return new FilingOutput({
    filing_id: "FO-002" as `FO-${string}`,
    declaration_id: "PD-002",
    reporting_period_start: "2025-01-01",
    reporting_period_end: "2025-12-31",
    calculation_run_id: "CR-002",
    computed_values: {
      test_value: 'A&B <test> "quote" \'single\' 9600 tCO2e',
    },
    eu_reference_dataset_id: "EU-CBAM-Annex-I",
    eu_reference_as_of_date: "2025-01-01",
    created_at: "2026-01-16T10:30:00Z",
    integrity_hash: "b".repeat(64),
    supersedes_record_id: null,
    superseded_at: null,
  });
}

function makeAuditPackage(): AuditEvidencePackage {
  return new AuditEvidencePackage({
    package_id: "AEP-001" as `AEP-${string}`,
    filing_output_id: "FO-001",
    calculation_run_id: "CR-001",
    emissions_data_record_ids: ["EDR-001"],
    decision_log_entries: [
      new DecisionLogEntry({
        log_id: "DLE-001" as `DLE-${string}`,
        actor_role: "Importer",
        action_type: "data_entry",
        action_description: "Entered supplier emissions data",
        justification_text: null,
        entity_reference_id: "EDR-001",
        entity_reference_type: "EmissionsDataRecord",
        timestamp: "2025-06-15T09:00:00Z",
      }),
    ],
    authorization_records: [
      new AuthorizationRecord({
        authorization_id: "AUTH-001" as `AUTH-${string}`,
        actor_role: "CFO",
        action_type: "sign_off",
        target_entity_id: "FO-001",
        target_entity_type: "FilingOutput",
        timestamp: "2025-06-15T11:00:00Z",
      }),
    ],
    override_justifications: [],
    methodology_ids: ["METH-001"],
    assumption_ids: ["ASM-001"],
    created_at: "2025-06-15T12:00:00Z",
    integrity_hash: "b".repeat(64),
  });
}

function makeAuditPackageWithOverrides(): AuditEvidencePackage {
  return new AuditEvidencePackage({
    package_id: "AEP-002" as `AEP-${string}`,
    filing_output_id: "FO-001",
    calculation_run_id: "CR-001",
    emissions_data_record_ids: ["EDR-001"],
    decision_log_entries: [],
    authorization_records: [],
    override_justifications: [
      new OverrideJustificationRecord({
        override_id: "OVR-001" as `OVR-${string}`,
        actor_role: "Engineer",
        justification_text: "Data corrected per supplier revision",
        target_entity_id: "EDR-001",
        target_entity_type: "EmissionsDataRecord",
        timestamp: "2025-06-15T10:00:00Z",
      }),
    ],
    methodology_ids: ["METH-001"],
    assumption_ids: ["ASM-001"],
    created_at: "2025-06-15T12:00:00Z",
    integrity_hash: "c".repeat(64),
  });
}

function extractSectionHeadings(html: string): string[] {
  const headings: string[] = [];
  const regex = /<h2>([^<]*)<\/h2>/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    headings.push(match[1]);
  }
  return headings;
}

function extractTableHeadersInSection(html: string, sectionHeading: string): string[] {
  const sections = html.split(/<section>/);
  for (const section of sections) {
    if (section.includes(`<h2>${sectionHeading}</h2>`)) {
      const headers: string[] = [];
      const regex = /<th>([^<]*)<\/th>/g;
      let match: RegExpExecArray | null;
      while ((match = regex.exec(section)) !== null) {
        headers.push(match[1]);
      }
      return headers;
    }
  }
  return [];
}

function extractCellInRow(html: string, header: string): string {
  const headers = html.match(/<th>([^<]*)<\/th>/g);
  if (!headers) return "";
  let colIndex = -1;
  for (let i = 0; i < headers.length; i++) {
    if (headers[i] === `<th>${header}</th>`) {
      colIndex = i;
      break;
    }
  }
  if (colIndex === -1) return "";
  const rows = html.match(/<tr>[\s\S]*?<\/tr>/g);
  if (!rows || rows.length < 2) return "";
  const dataRow = rows[1];
  if (!dataRow) return "";
  const cells = dataRow.match(/<td>([^<]*)<\/td>/g);
  if (!cells || !cells[colIndex]) return "";
  return cells[colIndex].replace(/<td>/, "").replace(/<\/td>/, "");
}

function countOccurrences(html: string, pattern: string): number {
  let count = 0;
  let pos = html.indexOf(pattern);
  while (pos !== -1) {
    count++;
    pos = html.indexOf(pattern, pos + 1);
  }
  return count;
}

describe("exportFilingOutputHtml", () => {
  it("returns a string", () => {
    const fo = makeFilingOutput();
    const html = exportFilingOutputHtml(fo);
    expect(typeof html).toBe("string");
  });

  it("contains <!DOCTYPE html>", () => {
    const fo = makeFilingOutput();
    const html = exportFilingOutputHtml(fo);
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
  });

  it("contains exactly 2 sections", () => {
    const fo = makeFilingOutput();
    const html = exportFilingOutputHtml(fo);
    const headings = extractSectionHeadings(html);
    expect(headings).toEqual(["Filing Output", "Computed Values"]);
  });

  it("table headers in Filing Output are sorted alphabetically", () => {
    const fo = makeFilingOutput();
    const html = exportFilingOutputHtml(fo);
    const headers = extractTableHeadersInSection(html, "Filing Output");
    const sorted = [...headers].sort();
    expect(headers).toEqual(sorted);
  });

  it("Computed Values headers start with computed_values.", () => {
    const fo = makeFilingOutput();
    const html = exportFilingOutputHtml(fo);
    const headers = extractTableHeadersInSection(html, "Computed Values");
    expect(headers.length).toBeGreaterThan(0);
    for (const h of headers) {
      expect(h).toMatch(/^computed_values\./);
    }
  });

  it("contains expected field values", () => {
    const fo = makeFilingOutput();
    const html = exportFilingOutputHtml(fo);
    expect(html).toContain(">FO-001<");
    expect(html).toContain(">1850 kgCO2e<");
  });

  it("null fields produce empty td cells", () => {
    const fo = makeFilingOutput();
    const html = exportFilingOutputHtml(fo);
    expect(html).toContain("<td></td>");
  });

  it("contains NO <script> tags", () => {
    const fo = makeFilingOutput();
    const html = exportFilingOutputHtml(fo);
    expect(countOccurrences(html, "<script")).toBe(0);
  });

  it("contains NO event handler attributes", () => {
    const fo = makeFilingOutput();
    const html = exportFilingOutputHtml(fo);
    expect(countOccurrences(html, "onclick")).toBe(0);
    expect(countOccurrences(html, "onload")).toBe(0);
    expect(countOccurrences(html, "onerror")).toBe(0);
  });

  it("does not mutate original entity", () => {
    const fo = makeFilingOutput();
    const snapshot = JSON.stringify(fo);
    exportFilingOutputHtml(fo);
    expect(JSON.stringify(fo)).toBe(snapshot);
  });

  it("is content-level deterministic", () => {
    const fo = makeFilingOutput();
    const html1 = exportFilingOutputHtml(fo);
    const html2 = exportFilingOutputHtml(fo);
    expect(html1).toBe(html2);
  });

  it("escapes HTML special characters in cell values", () => {
    const fo = makeFilingOutputWithSpecialChars();
    const html = exportFilingOutputHtml(fo);
    expect(html).toContain("&amp;");
    expect(html).toContain("&lt;test&gt;");
    expect(html).toContain("&quot;quote&quot;");
    expect(html).toContain("&#39;single&#39;");
    expect(html).toContain("9600 tCO2e");
    expect(html).not.toContain("<test>");
  });

  it("computed values strip trailing decimal zeros", () => {
    const fo = makeFilingOutput();
    const html = exportFilingOutputHtml(fo);
    expect(html).toContain("1850 kgCO2e");
    expect(html).not.toContain(".0000 kgCO2e");
    expect(html).not.toContain(".0000 tCO2e");
  });

  it("partial decimals are preserved in computed values", () => {
    const fo = new FilingOutput({
      filing_id: "FO-003" as `FO-${string}`,
      declaration_id: "PD-003",
      reporting_period_start: "2025-01-01",
      reporting_period_end: "2025-12-31",
      calculation_run_id: "CR-003",
      computed_values: { partial: "1850.5000 kgCO2e", exact: "2000.0000 kgCO2e" },
      eu_reference_dataset_id: "EU-CBAM-Annex-I",
      eu_reference_as_of_date: "2025-01-01",
      created_at: "2025-06-15T12:00:00Z",
      integrity_hash: "e".repeat(64),
      supersedes_record_id: null,
      superseded_at: null,
    });
    const html = exportFilingOutputHtml(fo);
    expect(html).toContain("1850.5 kgCO2e");
    expect(html).toContain("2000 kgCO2e");
    expect(html).not.toContain(".5000 kgCO2e");
    expect(html).not.toContain(".0000 kgCO2e");
  });

  it("non-numeric fields are not affected by normalization", () => {
    const fo = makeFilingOutput();
    const html = exportFilingOutputHtml(fo);
    expect(html).toContain(">FO-001<");
    expect(html).toContain(">PD-001<");
    expect(html).toContain(">CR-001<");
    expect(html).toContain(">2025-06-15T12:00:00Z<");
  });

  it("preserves ISO timestamps unchanged", () => {
    const fo = makeFilingOutput();
    const html = exportFilingOutputHtml(fo);
    expect(html).toContain("2025-06-15T12:00:00Z");
  });

  it("has correct document structure", () => {
    const fo = makeFilingOutput();
    const html = exportFilingOutputHtml(fo);
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('<meta charset="UTF-8">');
    expect(html).toContain("<title>");
    expect(html).toContain("<thead>");
    expect(html).toContain("<tbody>");
  });

  it("contains a static <style> block with border-collapse", () => {
    const fo = makeFilingOutput();
    const html = exportFilingOutputHtml(fo);
    expect(html).toContain("<style>");
    expect(html).toContain("</style>");
    expect(html).toContain("border-collapse: collapse");
  });
});

describe("exportAuditPackageHtml", () => {
  it("has expected sections without overrides", () => {
    const aep = makeAuditPackage();
    const html = exportAuditPackageHtml(aep);
    const headings = extractSectionHeadings(html);
    expect(headings).toEqual([
      "Audit Package",
      "Decision Log Entries",
      "Authorization Records",
    ]);
  });

  it("omits Override Justifications when empty", () => {
    const aep = makeAuditPackage();
    const html = exportAuditPackageHtml(aep);
    const headings = extractSectionHeadings(html);
    expect(headings).not.toContain("Override Justifications");
  });

  it("includes Override Justifications when non-empty", () => {
    const aep = makeAuditPackageWithOverrides();
    const html = exportAuditPackageHtml(aep);
    const headings = extractSectionHeadings(html);
    expect(headings).toContain("Override Justifications");
  });

  it("includes Decision Log Entries even when empty (header row only)", () => {
    const aep = makeAuditPackageWithOverrides();
    const html = exportAuditPackageHtml(aep);
    const headings = extractSectionHeadings(html);
    expect(headings).toContain("Decision Log Entries");
    const dlHeaders = extractTableHeadersInSection(html, "Decision Log Entries");
    expect(dlHeaders.length).toBeGreaterThan(0);
  });

  it("includes Authorization Records even when empty", () => {
    const aep = makeAuditPackageWithOverrides();
    const html = exportAuditPackageHtml(aep);
    const headings = extractSectionHeadings(html);
    expect(headings).toContain("Authorization Records");
    const authHeaders = extractTableHeadersInSection(html, "Authorization Records");
    expect(authHeaders.length).toBeGreaterThan(0);
  });

  it("Decision Log Entries has package_id column", () => {
    const aep = makeAuditPackage();
    const html = exportAuditPackageHtml(aep);
    const headers = extractTableHeadersInSection(html, "Decision Log Entries");
    expect(headers).toContain("package_id");
  });

  it("Authorization Records has package_id column", () => {
    const aep = makeAuditPackage();
    const html = exportAuditPackageHtml(aep);
    const headers = extractTableHeadersInSection(html, "Authorization Records");
    expect(headers).toContain("package_id");
  });

  it("all table headers are sorted", () => {
    const aep = makeAuditPackage();
    const html = exportAuditPackageHtml(aep);
    const headings = extractSectionHeadings(html);
    for (const heading of headings) {
      const headers = extractTableHeadersInSection(html, heading);
      const sorted = [...headers].sort();
      expect(headers).toEqual(sorted);
    }
  });

  it("contains NO <script> tags", () => {
    const aep = makeAuditPackage();
    const html = exportAuditPackageHtml(aep);
    expect(countOccurrences(html, "<script")).toBe(0);
  });

  it("does not mutate original entity", () => {
    const aep = makeAuditPackage();
    const snapshot = JSON.stringify(aep);
    exportAuditPackageHtml(aep);
    expect(JSON.stringify(aep)).toBe(snapshot);
  });

  it("is content-level deterministic", () => {
    const aep = makeAuditPackage();
    const html1 = exportAuditPackageHtml(aep);
    const html2 = exportAuditPackageHtml(aep);
    expect(html1).toBe(html2);
  });
});

describe("exportCombinedHtml", () => {
  it("returns a string", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const html = exportCombinedHtml(fo, aep);
    expect(typeof html).toBe("string");
  });

  it("has correct section order", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const html = exportCombinedHtml(fo, aep);
    const headings = extractSectionHeadings(html);
    expect(headings).toEqual([
      "Filing Output",
      "Computed Values",
      "Audit Package",
      "Decision Log Entries",
      "Authorization Records",
    ]);
  });

  it("includes Override Justifications when present", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackageWithOverrides();
    const html = exportCombinedHtml(fo, aep);
    const headings = extractSectionHeadings(html);
    expect(headings).toEqual([
      "Filing Output",
      "Computed Values",
      "Audit Package",
      "Decision Log Entries",
      "Authorization Records",
      "Override Justifications",
    ]);
  });

  it("combined section count equals sum of individual sections", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const filingHtml = exportFilingOutputHtml(fo);
    const auditHtml = exportAuditPackageHtml(aep);
    const combinedHtml = exportCombinedHtml(fo, aep);
    const filingCount = extractSectionHeadings(filingHtml).length;
    const auditCount = extractSectionHeadings(auditHtml).length;
    const combinedCount = extractSectionHeadings(combinedHtml).length;
    expect(combinedCount).toBe(filingCount + auditCount);
  });

  it("contains NO <script> tags", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const html = exportCombinedHtml(fo, aep);
    expect(countOccurrences(html, "<script")).toBe(0);
  });

  it("does not mutate original entities", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const foSnapshot = JSON.stringify(fo);
    const aepSnapshot = JSON.stringify(aep);
    exportCombinedHtml(fo, aep);
    expect(JSON.stringify(fo)).toBe(foSnapshot);
    expect(JSON.stringify(aep)).toBe(aepSnapshot);
  });

  it("is content-level deterministic", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const html1 = exportCombinedHtml(fo, aep);
    const html2 = exportCombinedHtml(fo, aep);
    expect(html1).toBe(html2);
  });

  it("starts with <!DOCTYPE html>", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const html = exportCombinedHtml(fo, aep);
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
  });
});

describe("HTML constraint compliance", () => {
  it("no <script> in any export variant", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackageWithOverrides();
    for (const html of [
      exportFilingOutputHtml(fo),
      exportAuditPackageHtml(aep),
      exportCombinedHtml(fo, aep),
    ]) {
      expect(countOccurrences(html, "<script")).toBe(0);
      expect(countOccurrences(html, "</script>")).toBe(0);
    }
  });

  it("no event handler attributes in any export variant", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    for (const html of [
      exportFilingOutputHtml(fo),
      exportAuditPackageHtml(aep),
      exportCombinedHtml(fo, aep),
    ]) {
      for (const attr of ["onclick", "onload", "onerror", "onmouseover", "onfocus"]) {
        expect(countOccurrences(html, attr)).toBe(0);
      }
    }
  });

  it("no javascript: protocol in any export variant", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    for (const html of [
      exportFilingOutputHtml(fo),
      exportAuditPackageHtml(aep),
      exportCombinedHtml(fo, aep),
    ]) {
      expect(countOccurrences(html, "javascript:")).toBe(0);
    }
  });

  it("computed values are normalized consistently across formats", () => {
    const fo = makeFilingOutput();
    const html = exportFilingOutputHtml(fo);
    expect(html).toContain("1850 kgCO2e");
    expect(html).not.toContain(".0000 kgCO2e");
    expect(html).not.toContain(".0000 tCO2e");
  });

  it("ISO timestamps preserved exactly", () => {
    const fo = makeFilingOutputWithSpecialChars();
    const html = exportFilingOutputHtml(fo);
    expect(html).toContain("2026-01-16T10:30:00Z");
  });
});
