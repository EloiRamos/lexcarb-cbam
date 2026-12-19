import { describe, it, expect } from "vitest";
import Papa from "papaparse";
import {
  exportFilingOutputCsv,
  exportAuditPackageCsv,
  exportCombinedCsvZip,
} from "../../../src/export/exportCsv.js";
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

describe("exportFilingOutputCsv", () => {
  it("produces valid CSV parsable by papaparse", () => {
    const fo = makeFilingOutput();
    const csv = exportFilingOutputCsv(fo);
    const result = Papa.parse(csv, { header: true, skipEmptyLines: true });
    expect(result.errors.length).toBe(0);
    expect(result.data.length).toBe(1);
  });

  it("has header row with sorted column names", () => {
    const fo = makeFilingOutput();
    const csv = exportFilingOutputCsv(fo);
    const lines = csv.split("\n").filter((l) => l.trim() !== "");
    const headers = lines[0]!.split(",");
    const sorted = [...headers].sort();
    expect(headers).toEqual(sorted);
  });

  it("has exactly 1 data row", () => {
    const fo = makeFilingOutput();
    const csv = exportFilingOutputCsv(fo);
    const result = Papa.parse(csv, { header: true, skipEmptyLines: true });
    expect(result.data.length).toBe(1);
  });

  it("is deterministic: identical input produces identical output", () => {
    const fo = makeFilingOutput();
    const csv1 = exportFilingOutputCsv(fo);
    const csv2 = exportFilingOutputCsv(fo);
    expect(csv1).toBe(csv2);
  });

  it("contains all FilingOutput fields", () => {
    const fo = makeFilingOutput();
    const csv = exportFilingOutputCsv(fo);
    const result = Papa.parse(csv, { header: true, skipEmptyLines: true });
    const row = result.data[0] as Record<string, string>;
    expect(row["filing_id"]).toBe("FO-001");
    expect(row["declaration_id"]).toBe("PD-001");
    expect(row["calculation_run_id"]).toBe("CR-001");
    expect(row["integrity_hash"]).toBe("a".repeat(64));
    expect(row["computed_values.total_emissions"]).toBe("1850.0000 kgCO2e");
  });

  it("correctly handles null values as empty cells", () => {
    const fo = makeFilingOutput();
    const csv = exportFilingOutputCsv(fo);
    const result = Papa.parse(csv, { header: true, skipEmptyLines: true });
    const row = result.data[0] as Record<string, string>;
    expect(row["supersedes_record_id"]).toBe("");
    expect(row["superseded_at"]).toBe("");
  });
});

describe("exportAuditPackageCsv", () => {
  it("returns a Map with expected file keys", () => {
    const aep = makeAuditPackage();
    const files = exportAuditPackageCsv(aep);
    expect(files.has("audit_evidence_package.csv")).toBe(true);
    expect(files.has("decision_log_entries.csv")).toBe(true);
    expect(files.has("authorization_records.csv")).toBe(true);
  });

  it("omits override_justifications.csv when empty", () => {
    const aep = makeAuditPackage();
    const files = exportAuditPackageCsv(aep);
    expect(files.has("override_justifications.csv")).toBe(false);
  });

  it("includes override_justifications.csv when non-empty", () => {
    const aep = makeAuditPackageWithOverrides();
    const files = exportAuditPackageCsv(aep);
    expect(files.has("override_justifications.csv")).toBe(true);
  });

  it("produces valid CSV for main AEP file with sorted headers", () => {
    const aep = makeAuditPackage();
    const files = exportAuditPackageCsv(aep);
    const csv = files.get("audit_evidence_package.csv")!;
    const result = Papa.parse(csv, { header: true, skipEmptyLines: true });
    expect(result.errors.length).toBe(0);
    const headers = result.meta.fields!;
    expect(headers).toEqual([...headers].sort());
  });

  it("produces valid CSV for decision_log_entries with sorted headers", () => {
    const aep = makeAuditPackage();
    const files = exportAuditPackageCsv(aep);
    const csv = files.get("decision_log_entries.csv")!;
    const result = Papa.parse(csv, { header: true, skipEmptyLines: true });
    expect(result.errors.length).toBe(0);
    const headers = result.meta.fields!;
    expect(headers).toEqual([...headers].sort());
  });

  it("decision_log_entries CSV has package_id foreign key", () => {
    const aep = makeAuditPackage();
    const files = exportAuditPackageCsv(aep);
    const csv = files.get("decision_log_entries.csv")!;
    const result = Papa.parse(csv, { header: true, skipEmptyLines: true });
    const headers = result.meta.fields!;
    expect(headers).toContain("package_id");
    const row = result.data[0] as Record<string, string>;
    expect(row["package_id"]).toBe("AEP-001");
  });

  it("authorization_records CSV has package_id foreign key", () => {
    const aep = makeAuditPackage();
    const files = exportAuditPackageCsv(aep);
    const csv = files.get("authorization_records.csv")!;
    const result = Papa.parse(csv, { header: true, skipEmptyLines: true });
    const headers = result.meta.fields!;
    expect(headers).toContain("package_id");
    const row = result.data[0] as Record<string, string>;
    expect(row["package_id"]).toBe("AEP-001");
  });

  it("is deterministic: identical input produces identical output", () => {
    const aep = makeAuditPackage();
    const files1 = exportAuditPackageCsv(aep);
    const files2 = exportAuditPackageCsv(aep);
    for (const key of files1.keys()) {
      expect(files1.get(key)).toBe(files2.get(key));
    }
    expect(Array.from(files1.keys()).sort()).toEqual(Array.from(files2.keys()).sort());
  });
});

describe("exportCombinedCsvZip", () => {
  it("returns a Uint8Array", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const zip = exportCombinedCsvZip(fo, aep);
    expect(zip).toBeInstanceOf(Uint8Array);
  });

  it("starts with PK (ZIP magic bytes)", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const zip = exportCombinedCsvZip(fo, aep);
    expect(zip[0]).toBe(0x50);
    expect(zip[1]).toBe(0x4b);
  });

  it("is deterministic: identical inputs produce identical bytes", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const zip1 = exportCombinedCsvZip(fo, aep);
    const zip2 = exportCombinedCsvZip(fo, aep);
    expect(zip1.length).toBe(zip2.length);
    for (let i = 0; i < zip1.length; i++) {
      expect(zip1[i]).toBe(zip2[i]);
    }
  });

  it("different inputs produce different outputs", () => {
    const fo1 = makeFilingOutput();
    const fo2 = new FilingOutput({
      filing_id: "FO-002" as `FO-${string}`,
      declaration_id: "PD-002",
      reporting_period_start: "2025-01-01",
      reporting_period_end: "2025-12-31",
      calculation_run_id: "CR-002",
      computed_values: { total_emissions: "2000.0000 kgCO2e" },
      eu_reference_dataset_id: "EU-CBAM-Annex-I",
      eu_reference_as_of_date: "2025-01-01",
      created_at: "2025-06-15T12:00:00Z",
      integrity_hash: "c".repeat(64),
      supersedes_record_id: null,
      superseded_at: null,
    });
    const aep = makeAuditPackage();
    const zip1 = exportCombinedCsvZip(fo1, aep);
    const zip2 = exportCombinedCsvZip(fo2, aep);
    let equal = true;
    if (zip1.length !== zip2.length) equal = false;
    else {
      for (let i = 0; i < zip1.length; i++) {
        if (zip1[i] !== zip2[i]) { equal = false; break; }
      }
    }
    expect(equal).toBe(false);
  });
});
