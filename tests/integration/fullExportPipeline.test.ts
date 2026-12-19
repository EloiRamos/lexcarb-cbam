import { describe, it, expect } from "vitest";
import { importAuditEvidencePackageJson, importCombinedJson } from "../../src/import/importJson.js";
import { computeHash } from "../../src/artifacts/hash.js";
import { runExportPipeline } from "../../src/export/runExportPipeline.js";
import type { ExportPipelineInput } from "../../src/export/runExportPipeline.js";
import { FilingOutput } from "../../src/entities/FilingOutput.js";
import { AuditEvidencePackage } from "../../src/entities/AuditEvidencePackage.js";
import { DecisionLogEntry } from "../../src/entities/DecisionLogEntry.js";
import { AuthorizationRecord } from "../../src/entities/AuthorizationRecord.js";

function uint8ArraysEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function uint8ArraysNotEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return true;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return true;
  }
  return false;
}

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

describe("runExportPipeline", () => {
  it("returns all four export artifacts", () => {
    const result = runExportPipeline(makeInput());

    expect(result.filing_output_json).toBeDefined();
    expect(result.audit_package_json).toBeDefined();
    expect(result.combined_json).toBeDefined();
    expect(result.combined_zip).toBeDefined();
  });

  it("filing_output_json is valid JSON with sorted keys", () => {
    const result = runExportPipeline(makeInput());
    const parsed = JSON.parse(result.filing_output_json);
    const keys = Object.keys(parsed);
    expect(keys).toEqual([...keys].sort());
  });

  it("audit_package_json is valid JSON with sorted keys", () => {
    const result = runExportPipeline(makeInput());
    const parsed = JSON.parse(result.audit_package_json);
    const keys = Object.keys(parsed);
    expect(keys).toEqual([...keys].sort());
  });

  it("combined_json is valid JSON wrapping both artifacts", () => {
    const result = runExportPipeline(makeInput());
    const parsed = JSON.parse(result.combined_json);
    expect(parsed.filing_output).toBeDefined();
    expect(parsed.audit_evidence_package).toBeDefined();
  });

  it("combined_json has sorted keys", () => {
    const result = runExportPipeline(makeInput());
    const keys = Object.keys(JSON.parse(result.combined_json));
    expect(keys).toEqual([...keys].sort());
  });

  it("preserves integrity_hash on FilingOutput in all JSON outputs", () => {
    const result = runExportPipeline(makeInput());
    const expectedHash = "a".repeat(64);

    const foParsed = JSON.parse(result.filing_output_json);
    expect(foParsed.integrity_hash).toBe(expectedHash);

    const combinedParsed = JSON.parse(result.combined_json);
    expect(combinedParsed.filing_output.integrity_hash).toBe(expectedHash);
  });

  it("preserves integrity_hash on AuditEvidencePackage in all JSON outputs", () => {
    const result = runExportPipeline(makeInput());
    const expectedHash = "b".repeat(64);

    const aepParsed = JSON.parse(result.audit_package_json);
    expect(aepParsed.integrity_hash).toBe(expectedHash);

    const combinedParsed = JSON.parse(result.combined_json);
    expect(combinedParsed.audit_evidence_package.integrity_hash).toBe(expectedHash);
  });

  it("combined_zip is a Uint8Array", () => {
    const result = runExportPipeline(makeInput());
    expect(result.combined_zip).toBeInstanceOf(Uint8Array);
  });

  it("combined_zip starts with PK (ZIP magic bytes)", () => {
    const result = runExportPipeline(makeInput());
    expect(result.combined_zip[0]).toBe(0x50);
    expect(result.combined_zip[1]).toBe(0x4b);
  });

  it("is byte-level deterministic: identical inputs produce identical outputs", () => {
    const result1 = runExportPipeline(makeInput());
    const result2 = runExportPipeline(makeInput());

    expect(result1.filing_output_json).toBe(result2.filing_output_json);
    expect(result1.audit_package_json).toBe(result2.audit_package_json);
    expect(result1.combined_json).toBe(result2.combined_json);
    expect(uint8ArraysEqual(result1.combined_zip, result2.combined_zip)).toBe(true);
  });

  it("does not mutate input entities", () => {
    const input = makeInput();
    const originalFoHash = input.filing_output.integrity_hash;
    const originalAepHash = input.audit_package.integrity_hash;
    const originalFoId = input.filing_output.filing_id;
    const originalAepId = input.audit_package.package_id;

    runExportPipeline(input);

    expect(input.filing_output.integrity_hash).toBe(originalFoHash);
    expect(input.audit_package.integrity_hash).toBe(originalAepHash);
    expect(input.filing_output.filing_id).toBe(originalFoId);
    expect(input.audit_package.package_id).toBe(originalAepId);
  });

  it("different inputs produce different outputs", () => {
    const input1 = makeInput();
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

    const result1 = runExportPipeline(input1);
    const result2 = runExportPipeline(input2);

    expect(result1.filing_output_json).not.toBe(result2.filing_output_json);
    expect(result1.combined_json).not.toBe(result2.combined_json);
    expect(uint8ArraysNotEqual(result1.combined_zip, result2.combined_zip)).toBe(true);
  });

  it("has no compliance fields in FilingOutput JSON", () => {
    const result = runExportPipeline(makeInput());
    const parsed = JSON.parse(result.filing_output_json);
    const keys = Object.keys(parsed);

    expect(keys).not.toContain("compliance_status");
    expect(keys).not.toContain("pass_fail");
    expect(keys).not.toContain("score");
    expect(keys).not.toContain("validation_result");
  });
});

describe("Export package contract (full pipeline)", () => {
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

  const EXPECTED_PACKAGE_FILES = [
    "audit_evidence_package.json",
    "combined.json",
    "filing_output.json",
  ];

  it("pipeline ZIP contains exactly the 3 expected files", () => {
    const result = runExportPipeline(makeInput());
    const filenames = decodeZipFilenames(result.combined_zip);
    expect(filenames.sort()).toEqual([...EXPECTED_PACKAGE_FILES].sort());
  });

  it("pipeline ZIP files are in alphabetical order", () => {
    const result = runExportPipeline(makeInput());
    const filenames = decodeZipFilenames(result.combined_zip);
    expect(filenames).toEqual([...filenames].sort());
  });

  it("pipeline ZIP entry count is 3", () => {
    const result = runExportPipeline(makeInput());
    const eocdOffset = result.combined_zip.length - 22;
    const entryCount = readUint16LE(result.combined_zip, eocdOffset + 10);
    expect(entryCount).toBe(3);
  });

  it("pipeline ZIP is byte-identical across 5 runs for same inputs", () => {
    const results: Uint8Array[] = [];
    for (let i = 0; i < 5; i++) {
      results.push(runExportPipeline(makeInput()).combined_zip);
    }
    for (let i = 1; i < results.length; i++) {
      expect(uint8ArraysEqual(results[0]!, results[i]!)).toBe(true);
    }
  });

  it("JSON response shape has exactly 4 top-level keys", () => {
    const result = runExportPipeline(makeInput());
    const keys = Object.keys(result);
    expect(keys.sort()).toEqual([
      "audit_package_json",
      "combined_json",
      "combined_zip",
      "filing_output_json",
    ]);
  });

  it("package file list is alphabetically sorted", () => {
    expect(EXPECTED_PACKAGE_FILES).toEqual([...EXPECTED_PACKAGE_FILES].sort());
  });
});

describe("historical audit package reconstruction", () => {
  it.each([
    {},
    { supersedes_record_id: null, superseded_at: null },
    { supersedes_record_id: "AEP-PREVIOUS", superseded_at: "2025-06-16T10:00:00Z" },
  ])("round-trips the exact artifact and ZIP bytes for %j", (correction) => {
    const historical = makeInput();
    const payload = { ...historical.audit_package, ...correction };
    const auditPackage = new AuditEvidencePackage({
      ...payload,
      integrity_hash: computeHash(payload, "integrity_hash"),
    });
    const first = runExportPipeline({ filing_output: historical.filing_output, audit_package: auditPackage });
    const standalone = importAuditEvidencePackageJson(first.audit_package_json);
    const combined = importCombinedJson(first.combined_json);
    expect(standalone.ok).toBe(true);
    expect(combined.ok).toBe(true);
    if (!standalone.ok || !combined.ok) throw new Error("Expected reconstructed artifacts.");
    expect(Object.hasOwn(standalone.artifact, "supersedes_record_id")).toBe(Object.hasOwn(correction, "supersedes_record_id"));
    expect(Object.hasOwn(standalone.artifact, "superseded_at")).toBe(Object.hasOwn(correction, "superseded_at"));
    const rebuilt = runExportPipeline({
      filing_output: combined.artifact.filing_output,
      audit_package: combined.artifact.audit_evidence_package,
    });
    expect(rebuilt.audit_package_json).toBe(first.audit_package_json);
    expect(rebuilt.combined_json).toBe(first.combined_json);
    expect(rebuilt.combined_zip).toEqual(first.combined_zip);
    expect(computeHash({ ...standalone.artifact }, "integrity_hash")).toBe(auditPackage.integrity_hash);
  });
});
