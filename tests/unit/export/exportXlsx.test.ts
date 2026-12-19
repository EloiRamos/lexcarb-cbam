import { describe, it, expect } from "vitest";
import XLSX from "xlsx";
import {
  exportFilingOutputXlsx,
  exportAuditPackageXlsx,
  exportCombinedXlsx,
} from "../../../src/export/exportXlsx.js";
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

function readWorkbook(buf: Uint8Array): XLSX.WorkBook {
  return XLSX.read(buf, { type: "array" });
}

function getSheetHeaders(
  wb: XLSX.WorkBook,
  sheetName: string,
): string[] {
  const ws = wb.Sheets[sheetName];
  if (!ws || !ws["!ref"]) return [];
  const range = XLSX.utils.decode_range(ws["!ref"]);
  const headers: string[] = [];
  for (let c = range.s.c; c <= range.e.c; c++) {
    const addr = XLSX.utils.encode_cell({ r: 0, c });
    const cell = ws[addr];
    headers.push(cell ? String(cell.v) : "");
  }
  return headers;
}

function getSheetData(
  wb: XLSX.WorkBook,
  sheetName: string,
): Record<string, string>[] {
  const ws = wb.Sheets[sheetName];
  if (!ws) return [];
  return XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: "" });
}

function hasFormulas(ws: XLSX.WorkSheet): boolean {
  if (!ws["!ref"]) return false;
  const range = XLSX.utils.decode_range(ws["!ref"]);
  for (let r = range.s.r; r <= range.e.r; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      const cell = ws[addr];
      if (cell && "f" in cell) return true;
    }
  }
  return false;
}

function workbookDataRowCount(wb: XLSX.WorkBook, sheetName: string): number {
  const ws = wb.Sheets[sheetName];
  if (!ws || !ws["!ref"]) return 0;
  const range = XLSX.utils.decode_range(ws["!ref"]);
  return range.e.r - range.s.r;
}

function structuralEqual(a: XLSX.WorkBook, b: XLSX.WorkBook): boolean {
  if (a.SheetNames.length !== b.SheetNames.length) return false;
  for (let i = 0; i < a.SheetNames.length; i++) {
    if (a.SheetNames[i] !== b.SheetNames[i]) return false;
  }
  for (const name of a.SheetNames) {
    const wsA = a.Sheets[name];
    const wsB = b.Sheets[name];
    const dataA = XLSX.utils.sheet_to_json<Record<string, string>>(wsA, { defval: "" });
    const dataB = XLSX.utils.sheet_to_json<Record<string, string>>(wsB, { defval: "" });
    if (JSON.stringify(dataA) !== JSON.stringify(dataB)) return false;
    const headersA = getSheetHeaders(a, name);
    const headersB = getSheetHeaders(b, name);
    if (JSON.stringify(headersA) !== JSON.stringify(headersB)) return false;
  }
  return true;
}

describe("exportFilingOutputXlsx", () => {
  it("returns Uint8Array", () => {
    const fo = makeFilingOutput();
    const buf = exportFilingOutputXlsx(fo);
    expect(buf).toBeInstanceOf(Uint8Array);
  });

  it("starts with XLSX magic bytes (PK ZIP header)", () => {
    const fo = makeFilingOutput();
    const buf = exportFilingOutputXlsx(fo);
    expect(buf[0]).toBe(0x50);
    expect(buf[1]).toBe(0x4b);
    expect(buf[2]).toBe(0x03);
    expect(buf[3]).toBe(0x04);
  });

  it("has expected sheet names: Filing Output, Computed Values", () => {
    const fo = makeFilingOutput();
    const wb = readWorkbook(exportFilingOutputXlsx(fo));
    expect(wb.SheetNames).toEqual(["Filing Output", "Computed Values"]);
  });

  it("Filing Output sheet has sorted headers", () => {
    const fo = makeFilingOutput();
    const wb = readWorkbook(exportFilingOutputXlsx(fo));
    const headers = getSheetHeaders(wb, "Filing Output");
    const sorted = [...headers].sort();
    expect(headers).toEqual(sorted);
  });

  it("Filing Output sheet has exactly 1 data row", () => {
    const fo = makeFilingOutput();
    const wb = readWorkbook(exportFilingOutputXlsx(fo));
    expect(workbookDataRowCount(wb, "Filing Output")).toBe(1);
  });

  it("Computed Values sheet has computed_values.* columns", () => {
    const fo = makeFilingOutput();
    const wb = readWorkbook(exportFilingOutputXlsx(fo));
    const headers = getSheetHeaders(wb, "Computed Values");
    expect(headers.length).toBeGreaterThan(0);
    for (const h of headers) {
      expect(h).toMatch(/^computed_values\./);
    }
  });

  it("contains expected field values", () => {
    const fo = makeFilingOutput();
    const wb = readWorkbook(exportFilingOutputXlsx(fo));
    const data = getSheetData(wb, "Filing Output");
    expect(data.length).toBe(1);
    expect(data[0]!["filing_id"]).toBe("FO-001");
    const computedData = getSheetData(wb, "Computed Values");
    expect(computedData.length).toBe(1);
    expect(computedData[0]!["computed_values.total_emissions"]).toBe(
      "1850.0000 kgCO2e",
    );
  });

  it("null fields produce empty cells", () => {
    const fo = makeFilingOutput();
    const wb = readWorkbook(exportFilingOutputXlsx(fo));
    const data = getSheetData(wb, "Filing Output");
    expect(data[0]!["supersedes_record_id"]).toBe("");
  });

  it("has no formulas in any cell", () => {
    const fo = makeFilingOutput();
    const wb = readWorkbook(exportFilingOutputXlsx(fo));
    for (const name of wb.SheetNames) {
      expect(hasFormulas(wb.Sheets[name])).toBe(false);
    }
  });

  it("is structurally deterministic: identical input produces identical structure", () => {
    const fo = makeFilingOutput();
    const wb1 = readWorkbook(exportFilingOutputXlsx(fo));
    const wb2 = readWorkbook(exportFilingOutputXlsx(fo));
    expect(structuralEqual(wb1, wb2)).toBe(true);
  });
});

describe("exportAuditPackageXlsx", () => {
  it("has expected sheet names without overrides", () => {
    const aep = makeAuditPackage();
    const wb = readWorkbook(exportAuditPackageXlsx(aep));
    expect(wb.SheetNames).toEqual([
      "Audit Package",
      "Decision Log Entries",
      "Authorization Records",
    ]);
  });

  it("omits Override Justifications when empty", () => {
    const aep = makeAuditPackage();
    const wb = readWorkbook(exportAuditPackageXlsx(aep));
    expect(wb.SheetNames).not.toContain("Override Justifications");
  });

  it("includes Override Justifications when non-empty", () => {
    const aep = makeAuditPackageWithOverrides();
    const wb = readWorkbook(exportAuditPackageXlsx(aep));
    expect(wb.SheetNames).toContain("Override Justifications");
  });

  it("Decision Log Entries has package_id FK column", () => {
    const aep = makeAuditPackage();
    const wb = readWorkbook(exportAuditPackageXlsx(aep));
    const headers = getSheetHeaders(wb, "Decision Log Entries");
    expect(headers).toContain("package_id");
    const data = getSheetData(wb, "Decision Log Entries");
    expect(data[0]!["package_id"]).toBe("AEP-001");
  });

  it("Authorization Records has package_id FK column", () => {
    const aep = makeAuditPackage();
    const wb = readWorkbook(exportAuditPackageXlsx(aep));
    const headers = getSheetHeaders(wb, "Authorization Records");
    expect(headers).toContain("package_id");
    const data = getSheetData(wb, "Authorization Records");
    expect(data[0]!["package_id"]).toBe("AEP-001");
  });

  it("all sheets have sorted headers", () => {
    const aep = makeAuditPackage();
    const wb = readWorkbook(exportAuditPackageXlsx(aep));
    for (const name of wb.SheetNames) {
      const headers = getSheetHeaders(wb, name);
      const sorted = [...headers].sort();
      expect(headers).toEqual(sorted);
    }
  });

  it("has no formulas in any sheet", () => {
    const aep = makeAuditPackage();
    const wb = readWorkbook(exportAuditPackageXlsx(aep));
    for (const name of wb.SheetNames) {
      expect(hasFormulas(wb.Sheets[name])).toBe(false);
    }
  });

  it("is structurally deterministic", () => {
    const aep = makeAuditPackage();
    const wb1 = readWorkbook(exportAuditPackageXlsx(aep));
    const wb2 = readWorkbook(exportAuditPackageXlsx(aep));
    expect(structuralEqual(wb1, wb2)).toBe(true);
  });

  it("includes Decision Log Entries and Authorization Records even when empty", () => {
    const aep = makeAuditPackageWithOverrides();
    const wb = readWorkbook(exportAuditPackageXlsx(aep));
    expect(wb.SheetNames).toContain("Decision Log Entries");
    expect(wb.SheetNames).toContain("Authorization Records");
    expect(workbookDataRowCount(wb, "Decision Log Entries")).toBe(0);
    expect(workbookDataRowCount(wb, "Authorization Records")).toBe(0);
    const dlHeaders = getSheetHeaders(wb, "Decision Log Entries");
    expect(dlHeaders.length).toBeGreaterThan(0);
    const authHeaders = getSheetHeaders(wb, "Authorization Records");
    expect(authHeaders.length).toBeGreaterThan(0);
  });

  it("returns Uint8Array", () => {
    const aep = makeAuditPackage();
    const buf = exportAuditPackageXlsx(aep);
    expect(buf).toBeInstanceOf(Uint8Array);
  });
});

describe("exportCombinedXlsx", () => {
  it("returns Uint8Array", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const buf = exportCombinedXlsx(fo, aep);
    expect(buf).toBeInstanceOf(Uint8Array);
  });

  it("has correct sheet order", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const wb = readWorkbook(exportCombinedXlsx(fo, aep));
    expect(wb.SheetNames).toEqual([
      "Filing Output",
      "Computed Values",
      "Audit Package",
      "Decision Log Entries",
      "Authorization Records",
    ]);
  });

  it("includes Override Justifications in combined when present", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackageWithOverrides();
    const wb = readWorkbook(exportCombinedXlsx(fo, aep));
    expect(wb.SheetNames).toEqual([
      "Filing Output",
      "Computed Values",
      "Audit Package",
      "Decision Log Entries",
      "Authorization Records",
      "Override Justifications",
    ]);
  });

  it("combined sheet count equals sum of individual sheets", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const filingWb = readWorkbook(exportFilingOutputXlsx(fo));
    const auditWb = readWorkbook(exportAuditPackageXlsx(aep));
    const combinedWb = readWorkbook(exportCombinedXlsx(fo, aep));
    expect(combinedWb.SheetNames.length).toBe(
      filingWb.SheetNames.length + auditWb.SheetNames.length,
    );
  });

  it("is structurally deterministic", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const wb1 = readWorkbook(exportCombinedXlsx(fo, aep));
    const wb2 = readWorkbook(exportCombinedXlsx(fo, aep));
    expect(structuralEqual(wb1, wb2)).toBe(true);
  });

  it("starts with XLSX magic bytes", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const buf = exportCombinedXlsx(fo, aep);
    expect(buf[0]).toBe(0x50);
    expect(buf[1]).toBe(0x4b);
  });
});

describe("XLSX constraint compliance", () => {
  it("export does not mutate original entity", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const foSnapshot = JSON.stringify(fo);
    const aepSnapshot = JSON.stringify(aep);
    exportFilingOutputXlsx(fo);
    exportAuditPackageXlsx(aep);
    exportCombinedXlsx(fo, aep);
    expect(JSON.stringify(fo)).toBe(foSnapshot);
    expect(JSON.stringify(aep)).toBe(aepSnapshot);
  });

  it("no formulas in combined workbook", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackageWithOverrides();
    const wb = readWorkbook(exportCombinedXlsx(fo, aep));
    for (const name of wb.SheetNames) {
      expect(hasFormulas(wb.Sheets[name])).toBe(false);
    }
  });
});
