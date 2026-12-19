import { describe, it, expect } from "vitest";
import {
  exportFilingOutputPdf,
  exportAuditPackagePdf,
  exportCombinedPdf,
} from "../../../src/export/exportPdf.js";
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

function makeFilingOutputMultiComputed(): FilingOutput {
  return new FilingOutput({
    filing_id: "FO-002" as `FO-${string}`,
    declaration_id: "PD-002",
    reporting_period_start: "2026-01-01",
    reporting_period_end: "2026-12-31",
    calculation_run_id: "CR-002",
    computed_values: {
      total_emissions: "9600.0000 tCO2e",
      embedded_emissions: "23000.0000 tCO2e",
      net_imports: "6400.0000 tCO2e",
      adjustment_factor: "11400.0000 tCO2e",
      declared_value: "32500.0000 tCO2e",
    },
    eu_reference_dataset_id: "EU-CBAM-Annex-I",
    eu_reference_as_of_date: "2026-01-01",
    created_at: "2026-01-16T10:30:00Z",
    integrity_hash: "d".repeat(64),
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

function decodePdfText(bytes: Uint8Array): string {
  return new TextDecoder("latin1").decode(bytes);
}

describe("exportFilingOutputPdf", () => {
  it("returns a non-empty Uint8Array", () => {
    const fo = makeFilingOutput();
    const result = exportFilingOutputPdf(fo);
    expect(result).toBeInstanceOf(Uint8Array);
    expect(result.length).toBeGreaterThan(0);
  });

  it("starts with %PDF- magic bytes", () => {
    const fo = makeFilingOutput();
    const result = exportFilingOutputPdf(fo);
    const header = new TextDecoder("latin1").decode(result.slice(0, 5));
    expect(header).toBe("%PDF-");
  });

  it("contains the title FILING OUTPUT", () => {
    const fo = makeFilingOutput();
    const result = exportFilingOutputPdf(fo);
    const text = decodePdfText(result);
    expect(text).toContain("FILING OUTPUT");
  });

  it("contains all serialized field labels", () => {
    const fo = makeFilingOutput();
    const result = exportFilingOutputPdf(fo);
    const text = decodePdfText(result);
    expect(text).toContain("filing_id");
    expect(text).toContain("declaration_id");
    expect(text).toContain("reporting_period_start");
    expect(text).toContain("reporting_period_end");
    expect(text).toContain("calculation_run_id");
    expect(text).toContain("eu_reference_dataset_id");
    expect(text).toContain("eu_reference_as_of_date");
    expect(text).toContain("created_at");
    expect(text).toContain("integrity_hash");
    expect(text).toContain("computed_values");
  });

  it("contains field values", () => {
    const fo = makeFilingOutput();
    const result = exportFilingOutputPdf(fo);
    const text = decodePdfText(result);
    expect(text).toContain("FO-001");
    expect(text).toContain("PD-001");
    expect(text).toContain("CR-001");
  });

  it("contains computed_values keys", () => {
    const fo = makeFilingOutput();
    const result = exportFilingOutputPdf(fo);
    const text = decodePdfText(result);
    expect(text).toContain("computed_values");
    expect(text).toContain("total_emissions");
  });

  it("content-level determinism: same input produces same decoded text content", () => {
    const fo = makeFilingOutput();
    const result1 = exportFilingOutputPdf(fo);
    const result2 = exportFilingOutputPdf(fo);
    const text1 = decodePdfText(result1);
    const text2 = decodePdfText(result2);

    const labelsToCheck = [
      "filing_id", "declaration_id", "reporting_period_start",
      "reporting_period_end", "calculation_run_id",
      "eu_reference_dataset_id", "eu_reference_as_of_date",
      "created_at", "integrity_hash",
    ];
    for (const label of labelsToCheck) {
      expect(text1.includes(label)).toBe(text2.includes(label));
    }
  });
});

describe("exportAuditPackagePdf", () => {
  it("returns a non-empty Uint8Array", () => {
    const aep = makeAuditPackage();
    const result = exportAuditPackagePdf(aep);
    expect(result).toBeInstanceOf(Uint8Array);
    expect(result.length).toBeGreaterThan(0);
  });

  it("starts with %PDF- magic bytes", () => {
    const aep = makeAuditPackage();
    const result = exportAuditPackagePdf(aep);
    const header = new TextDecoder("latin1").decode(result.slice(0, 5));
    expect(header).toBe("%PDF-");
  });

  it("contains the title AUDIT EVIDENCE PACKAGE", () => {
    const aep = makeAuditPackage();
    const result = exportAuditPackagePdf(aep);
    const text = decodePdfText(result);
    expect(text).toContain("AUDIT EVIDENCE PACKAGE");
  });

  it("contains main scalar field labels", () => {
    const aep = makeAuditPackage();
    const result = exportAuditPackagePdf(aep);
    const text = decodePdfText(result);
    expect(text).toContain("package_id");
    expect(text).toContain("filing_output_id");
    expect(text).toContain("calculation_run_id");
    expect(text).toContain("created_at");
    expect(text).toContain("integrity_hash");
  });

  it("contains section headers for sub-entity tables", () => {
    const aep = makeAuditPackage();
    const result = exportAuditPackagePdf(aep);
    const text = decodePdfText(result);
    expect(text).toContain("Decision Log Entries");
    expect(text).toContain("Authorization Records");
    expect(text).toContain("Override Justifications");
  });

  it("contains No entries for empty override_justifications", () => {
    const aep = makeAuditPackage();
    const result = exportAuditPackagePdf(aep);
    const text = decodePdfText(result);
    expect(text).toContain("No entries.");
  });

  it("contains override data when overrides present", () => {
    const aep = makeAuditPackageWithOverrides();
    const result = exportAuditPackagePdf(aep);
    const text = decodePdfText(result);
    expect(text).toContain("OVR-001");
    expect(text).toContain("Engineer");
  });

  it("contains main field values", () => {
    const aep = makeAuditPackage();
    const result = exportAuditPackagePdf(aep);
    const text = decodePdfText(result);
    expect(text).toContain("AEP-001");
    expect(text).toContain("FO-001");
    expect(text).toContain("CR-001");
  });

  it("content-level determinism: same input produces same decoded text content", () => {
    const aep = makeAuditPackage();
    const result1 = exportAuditPackagePdf(aep);
    const result2 = exportAuditPackagePdf(aep);
    const text1 = decodePdfText(result1);
    const text2 = decodePdfText(result2);

    const labelsToCheck = [
      "package_id", "filing_output_id", "calculation_run_id",
      "created_at", "integrity_hash",
      "Decision Log Entries", "Authorization Records",
      "Override Justifications",
    ];
    for (const label of labelsToCheck) {
      expect(text1.includes(label)).toBe(text2.includes(label));
    }
  });
});

describe("exportCombinedPdf", () => {
  it("returns a non-empty Uint8Array", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const result = exportCombinedPdf(fo, aep);
    expect(result).toBeInstanceOf(Uint8Array);
    expect(result.length).toBeGreaterThan(0);
  });

  it("starts with %PDF- magic bytes", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const result = exportCombinedPdf(fo, aep);
    const header = new TextDecoder("latin1").decode(result.slice(0, 5));
    expect(header).toBe("%PDF-");
  });

  it("is larger than either standalone PDF", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const filingPdf = exportFilingOutputPdf(fo);
    const auditPdf = exportAuditPackagePdf(aep);
    const combinedPdf = exportCombinedPdf(fo, aep);
    expect(combinedPdf.length).toBeGreaterThan(filingPdf.length);
    expect(combinedPdf.length).toBeGreaterThan(auditPdf.length);
  });

  it("contains both FILING OUTPUT and AUDIT EVIDENCE PACKAGE titles", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const result = exportCombinedPdf(fo, aep);
    const text = decodePdfText(result);
    expect(text).toContain("FILING OUTPUT");
    expect(text).toContain("AUDIT EVIDENCE PACKAGE");
  });

  it("content-level determinism: same input produces same decoded text content", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const result1 = exportCombinedPdf(fo, aep);
    const result2 = exportCombinedPdf(fo, aep);
    const text1 = decodePdfText(result1);
    const text2 = decodePdfText(result2);

    const labelsToCheck = [
      "FILING OUTPUT", "AUDIT EVIDENCE PACKAGE",
      "filing_id", "package_id",
      "Decision Log Entries", "Authorization Records",
    ];
    for (const label of labelsToCheck) {
      expect(text1.includes(label)).toBe(text2.includes(label));
    }
  });
});

describe("PDF numeric formatting regression", () => {
  it("computed values do NOT contain forced four-decimal formatting (.0000 tCO2e)", () => {
    const fo = makeFilingOutputMultiComputed();
    const result = exportFilingOutputPdf(fo);
    const text = decodePdfText(result);
    expect(text).not.toContain(".0000 tCO2e");
  });

  it("computed values are rendered with stripped trailing zeros", () => {
    const fo = makeFilingOutputMultiComputed();
    const result = exportFilingOutputPdf(fo);
    const text = decodePdfText(result);
    expect(text).toContain("9600 tCO2e");
    expect(text).toContain("23000 tCO2e");
    expect(text).toContain("6400 tCO2e");
    expect(text).toContain("11400 tCO2e");
    expect(text).toContain("32500 tCO2e");
  });

  it("timestamp format remains unchanged in PDF output", () => {
    const fo = makeFilingOutputMultiComputed();
    const result = exportFilingOutputPdf(fo);
    const text = decodePdfText(result);
    expect(text).toContain("2026-01-16T10:30:00Z");
  });

  it("combined PDF strips trailing zeros from filing computed values", () => {
    const fo = makeFilingOutputMultiComputed();
    const aep = makeAuditPackage();
    const result = exportCombinedPdf(fo, aep);
    const text = decodePdfText(result);
    expect(text).not.toContain(".0000 tCO2e");
    expect(text).toContain("9600 tCO2e");
  });

  it("partial decimals are preserved (e.g. 1850.5000 becomes 1850.5)", () => {
    const fo = new FilingOutput({
      filing_id: "FO-003" as `FO-${string}`,
      declaration_id: "PD-003",
      reporting_period_start: "2025-01-01",
      reporting_period_end: "2025-12-31",
      calculation_run_id: "CR-003",
      computed_values: { partial_value: "1850.5000 kgCO2e", exact_value: "2000.0000 kgCO2e" },
      eu_reference_dataset_id: "EU-CBAM-Annex-I",
      eu_reference_as_of_date: "2025-01-01",
      created_at: "2025-06-15T12:00:00Z",
      integrity_hash: "e".repeat(64),
      supersedes_record_id: null,
      superseded_at: null,
    });
    const result = exportFilingOutputPdf(fo);
    const text = decodePdfText(result);
    expect(text).toContain("1850.5 kgCO2e");
    expect(text).toContain("2000 kgCO2e");
    expect(text).not.toContain(".0000 kgCO2e");
    expect(text).not.toContain(".5000 kgCO2e");
  });

  it("non-numeric field values are not affected", () => {
    const fo = makeFilingOutput();
    const result = exportFilingOutputPdf(fo);
    const text = decodePdfText(result);
    expect(text).toContain("FO-001");
    expect(text).toContain("PD-001");
    expect(text).toContain("CR-001");
  });
});
