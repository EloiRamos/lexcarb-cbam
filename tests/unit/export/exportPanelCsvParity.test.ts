import Papa from "papaparse";
import { describe, expect, it } from "vitest";
import {
  flattenAuditPackage,
  flattenFilingOutput,
  flattenSubEntity,
} from "../../../src/export/flatten.js";
import {
  exportAuditPackageCsv,
  exportCombinedCsvZip,
  exportFilingOutputCsv,
} from "../../../src/export/exportCsv.js";
import { buildDeterministicZip } from "../../../src/export/exportZip.js";

function makeFilingRecord(): Record<string, unknown> {
  return {
    filing_id: "FO-001",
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
  };
}

function makeAuditRecord(): Record<string, unknown> {
  return {
    package_id: "AEP-001",
    filing_output_id: "FO-001",
    calculation_run_id: "CR-001",
    emissions_data_record_ids: ["EDR-001"],
    decision_log_entries: [
      {
        log_id: "DLE-001",
        actor_role: "Importer",
        action_type: "data_entry",
        action_description: "Entered supplier emissions data",
        justification_text: null,
        entity_reference_id: "EDR-001",
        entity_reference_type: "EmissionsDataRecord",
        timestamp: "2025-06-15T09:00:00Z",
      },
    ],
    authorization_records: [
      {
        authorization_id: "AUTH-001",
        actor_role: "CFO",
        action_type: "sign_off",
        target_entity_id: "FO-001",
        target_entity_type: "FilingOutput",
        timestamp: "2025-06-15T11:00:00Z",
      },
    ],
    override_justifications: [
      {
        override_id: "OVR-001",
        actor_role: "Engineer",
        justification_text: "Data corrected per supplier revision",
        target_entity_id: "EDR-001",
        target_entity_type: "EmissionsDataRecord",
        timestamp: "2025-06-15T10:00:00Z",
      },
    ],
    methodology_ids: ["METH-001"],
    assumption_ids: ["ASM-001"],
    created_at: "2025-06-15T12:00:00Z",
    integrity_hash: "b".repeat(64),
  };
}

function legacyRecordToFilingCsv(record: Record<string, unknown>): string {
  const flat = flattenFilingOutput(record);
  const sortedKeys = Object.keys(flat).sort();
  const row: Record<string, string> = {};
  for (const key of sortedKeys) {
    row[key] = flat[key] ?? "";
  }
  return Papa.unparse([row], { columns: sortedKeys, header: true });
}

function legacyRecordToAuditCsvFiles(record: Record<string, unknown>): Map<string, string> {
  const mainFlat = flattenAuditPackage(record);
  const mainKeys = Object.keys(mainFlat).sort();
  const mainRow: Record<string, string> = {};
  for (const key of mainKeys) {
    mainRow[key] = mainFlat[key] ?? "";
  }
  const files = new Map<string, string>();
  files.set("audit_evidence_package.csv", Papa.unparse([mainRow], { columns: mainKeys, header: true }));

  const dlEntries = (record["decision_log_entries"] ?? []) as readonly Record<string, unknown>[];
  if (dlEntries.length > 0) {
    const rows = dlEntries.map((entry) => {
      const flat = flattenSubEntity({ ...entry, package_id: record["package_id"] });
      const sorted = Object.keys(flat).sort();
      const row: Record<string, string> = {};
      for (const key of sorted) row[key] = flat[key] ?? "";
      return row;
    });
    files.set("decision_log_entries.csv", Papa.unparse(rows, { columns: Object.keys(rows[0]!).sort(), header: true }));
  }

  const authRecords = (record["authorization_records"] ?? []) as readonly Record<string, unknown>[];
  if (authRecords.length > 0) {
    const rows = authRecords.map((entry) => {
      const flat = flattenSubEntity({ ...entry, package_id: record["package_id"] });
      const sorted = Object.keys(flat).sort();
      const row: Record<string, string> = {};
      for (const key of sorted) row[key] = flat[key] ?? "";
      return row;
    });
    files.set("authorization_records.csv", Papa.unparse(rows, { columns: Object.keys(rows[0]!).sort(), header: true }));
  }

  const overrideRecords = (record["override_justifications"] ?? []) as readonly Record<string, unknown>[];
  if (overrideRecords.length > 0) {
    const rows = overrideRecords.map((entry) => {
      const flat = flattenSubEntity({ ...entry, package_id: record["package_id"] });
      const sorted = Object.keys(flat).sort();
      const row: Record<string, string> = {};
      for (const key of sorted) row[key] = flat[key] ?? "";
      return row;
    });
    files.set("override_justifications.csv", Papa.unparse(rows, { columns: Object.keys(rows[0]!).sort(), header: true }));
  }

  return files;
}

function legacyExportCombinedCsvZip(
  filingRecord: Record<string, unknown>,
  auditRecord: Record<string, unknown>,
): Uint8Array {
  const allFiles = new Map<string, string>();
  allFiles.set("filing_output.csv", legacyRecordToFilingCsv(filingRecord));
  const auditFiles = legacyRecordToAuditCsvFiles(auditRecord);
  for (const [name, content] of auditFiles.entries()) {
    allFiles.set(name, content);
  }
  return buildDeterministicZip(allFiles);
}

function decodeZipEntries(zip: Uint8Array): Map<string, string> {
  const entries = new Map<string, string>();
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  const textDecoder = new TextDecoder();
  let offset = 0;

  while (offset + 4 <= zip.length) {
    const signature = view.getUint32(offset, true);
    if (signature !== 0x04034b50) break;

    const compressedSize = view.getUint32(offset + 18, true);
    const filenameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    const filenameStart = offset + 30;
    const filenameEnd = filenameStart + filenameLength;
    const contentStart = filenameEnd + extraLength;
    const contentEnd = contentStart + compressedSize;

    const filename = textDecoder.decode(zip.slice(filenameStart, filenameEnd));
    const content = textDecoder.decode(zip.slice(contentStart, contentEnd));
    entries.set(filename, content);

    offset = contentEnd;
  }

  return entries;
}

describe("ExportPanel CSV parity with canonical exportCsv path", () => {
  it("preserves filing CSV content parity", () => {
    const filingRecord = makeFilingRecord();

    const legacy = legacyRecordToFilingCsv(filingRecord);
    const canonical = exportFilingOutputCsv(filingRecord as any);

    expect(canonical).toBe(legacy);
  });

  it("preserves audit CSV package file set and content parity", () => {
    const auditRecord = makeAuditRecord();

    const legacyFiles = legacyRecordToAuditCsvFiles(auditRecord);
    const canonicalFiles = exportAuditPackageCsv(auditRecord as any);

    expect(Array.from(canonicalFiles.keys()).sort()).toEqual(Array.from(legacyFiles.keys()).sort());
    for (const [name, content] of legacyFiles.entries()) {
      expect(canonicalFiles.get(name)).toBe(content);
    }
  });

  it("preserves combined CSV ZIP file set and CSV content parity", () => {
    const filingRecord = makeFilingRecord();
    const auditRecord = makeAuditRecord();

    const legacyZip = legacyExportCombinedCsvZip(filingRecord, auditRecord);
    const canonicalZip = exportCombinedCsvZip(filingRecord as any, auditRecord as any);

    const legacyEntries = decodeZipEntries(legacyZip);
    const canonicalEntries = decodeZipEntries(canonicalZip);

    expect(Array.from(canonicalEntries.keys()).sort()).toEqual(Array.from(legacyEntries.keys()).sort());
    for (const [name, content] of legacyEntries.entries()) {
      expect(canonicalEntries.get(name)).toBe(content);
    }
  });

  it("is deterministic for identical inputs", () => {
    const filingRecord = makeFilingRecord();
    const auditRecord = makeAuditRecord();

    const zip1 = exportCombinedCsvZip(filingRecord as any, auditRecord as any);
    const zip2 = exportCombinedCsvZip(filingRecord as any, auditRecord as any);

    expect(zip1).toEqual(zip2);
  });
});
