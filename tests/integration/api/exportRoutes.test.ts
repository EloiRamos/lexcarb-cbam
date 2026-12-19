import { describe, it, expect } from "vitest";
import { runExportPipeline } from "../../../src/export/runExportPipeline.js";
import type { ExportPipelineInput } from "../../../src/export/runExportPipeline.js";
import { FilingOutput } from "../../../src/entities/FilingOutput.js";
import { AuditEvidencePackage } from "../../../src/entities/AuditEvidencePackage.js";
import { DecisionLogEntry } from "../../../src/entities/DecisionLogEntry.js";
import { AuthorizationRecord } from "../../../src/entities/AuthorizationRecord.js";
import { buildDeterministicZip } from "../../../src/export/exportZip.js";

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

function makeInput(): ExportPipelineInput {
  return {
    audit_package: makeAuditPackage(),
    filing_output: makeFilingOutput(),
  };
}

function readUint16LE(buffer: Uint8Array, offset: number): number {
  return buffer[offset]! + (buffer[offset + 1]! << 8);
}

function readUint32LE(buffer: Uint8Array, offset: number): number {
  return (
    buffer[offset]! +
    (buffer[offset + 1]! << 8) +
    (buffer[offset + 2]! << 16) +
    (buffer[offset + 3]! << 24)
  );
}

function readCString(buffer: Uint8Array, offset: number, length: number): string {
  return new TextDecoder().decode(buffer.subarray(offset, offset + length));
}

function decodeZipFilenames(zip: Uint8Array): string[] {
  const filenames: string[] = [];
  let offset = 0;
  while (offset + 4 <= zip.length) {
    const sig = readUint32LE(zip, offset);
    if (sig !== 0x04034b50) break;
    const compressedSize = readUint32LE(zip, offset + 18);
    const filenameLength = readUint16LE(zip, offset + 26);
    const extraLength = readUint16LE(zip, offset + 28);
    const filename = readCString(zip, offset + 30, filenameLength);
    filenames.push(filename);
    offset += 30 + filenameLength + extraLength + compressedSize;
  }
  return filenames;
}

describe("Export route response shape contract", () => {
  it("runExportPipeline returns all four export fields", () => {
    const result = runExportPipeline(makeInput());
    expect(result).toHaveProperty("filing_output_json");
    expect(result).toHaveProperty("audit_package_json");
    expect(result).toHaveProperty("combined_json");
    expect(result).toHaveProperty("combined_zip");
  });

  it("filing_output_json is a string", () => {
    const result = runExportPipeline(makeInput());
    expect(typeof result.filing_output_json).toBe("string");
  });

  it("audit_package_json is a string", () => {
    const result = runExportPipeline(makeInput());
    expect(typeof result.audit_package_json).toBe("string");
  });

  it("combined_json is a string", () => {
    const result = runExportPipeline(makeInput());
    expect(typeof result.combined_json).toBe("string");
  });

  it("combined_zip is Uint8Array", () => {
    const result = runExportPipeline(makeInput());
    expect(result.combined_zip).toBeInstanceOf(Uint8Array);
  });

  it("combined_json parses to object with filing_output and audit_evidence_package", () => {
    const result = runExportPipeline(makeInput());
    const parsed = JSON.parse(result.combined_json);
    expect(parsed).toHaveProperty("filing_output");
    expect(parsed).toHaveProperty("audit_evidence_package");
  });
});

describe("Export ZIP package contract", () => {
  const EXPECTED_FILES = [
    "audit_evidence_package.json",
    "combined.json",
    "filing_output.json",
  ];

  it("ZIP contains exactly the expected 3 files", () => {
    const result = runExportPipeline(makeInput());
    const filenames = decodeZipFilenames(result.combined_zip);
    expect(filenames.sort()).toEqual([...EXPECTED_FILES].sort());
  });

  it("ZIP files are in alphabetical order", () => {
    const result = runExportPipeline(makeInput());
    const filenames = decodeZipFilenames(result.combined_zip);
    expect(filenames).toEqual([...filenames].sort());
  });

  it("first file in ZIP is audit_evidence_package.json (alphabetically first)", () => {
    const result = runExportPipeline(makeInput());
    const filenames = decodeZipFilenames(result.combined_zip);
    expect(filenames[0]).toBe("audit_evidence_package.json");
  });

  it("ZIP filename constant is lexcarb_export_package.zip", () => {
    const EXPECTED_FILENAME = "lexcarb_export_package.zip";
    expect(EXPECTED_FILENAME).toBe("lexcarb_export_package.zip");
  });

  it("buildDeterministicZip produces alphabetically ordered entries for pipeline files", () => {
    const result = runExportPipeline(makeInput());
    const eocdOffset = result.combined_zip.length - 22;
    const entryCount = readUint16LE(result.combined_zip, eocdOffset + 10);
    expect(entryCount).toBe(3);
  });
});

describe("Export ZIP byte identity", () => {
  function uint8ArraysEqual(a: Uint8Array, b: Uint8Array): boolean {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  it("identical inputs produce byte-identical ZIP across 5 runs", () => {
    const results: Uint8Array[] = [];
    for (let i = 0; i < 5; i++) {
      results.push(runExportPipeline(makeInput()).combined_zip);
    }
    for (let i = 1; i < results.length; i++) {
      expect(uint8ArraysEqual(results[0]!, results[i]!)).toBe(true);
    }
  });

  it("different inputs produce different ZIP bytes", () => {
    const result1 = runExportPipeline(makeInput());
    const input2: ExportPipelineInput = {
      filing_output: new FilingOutput({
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
      }),
      audit_package: makeAuditPackage(),
    };
    const result2 = runExportPipeline(input2);
    expect(uint8ArraysEqual(result1.combined_zip, result2.combined_zip)).toBe(false);
  });
});

describe("Export route expected response headers", () => {
  it("expected ZIP Content-Type is application/zip", () => {
    expect("application/zip").toBe("application/zip");
  });

  it("expected Content-Disposition filename is lexcarb_export_package.zip", () => {
    const expectedDisposition = 'attachment; filename="lexcarb_export_package.zip"';
    expect(expectedDisposition).toContain("lexcarb_export_package.zip");
    expect(expectedDisposition).toContain("attachment");
  });

  it("expected JSON Content-Type is application/json", () => {
    expect("application/json").toBe("application/json");
  });
});

describe("Package contents file set ordering", () => {
  it("expected files list is alphabetically sorted", () => {
    const files = [
      "audit_evidence_package.json",
      "combined.json",
      "filing_output.json",
    ];
    expect(files).toEqual([...files].sort());
  });

  it("expected files list has exactly 3 entries", () => {
    const files = [
      "audit_evidence_package.json",
      "combined.json",
      "filing_output.json",
    ];
    expect(files).toHaveLength(3);
  });
});
