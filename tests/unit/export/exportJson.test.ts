import { describe, it, expect } from "vitest";
import {
  exportFilingOutputJson,
  exportAuditPackageJson,
  exportCombinedJson,
} from "../../../src/export/exportJson.js";
import { FilingOutput } from "../../../src/entities/FilingOutput.js";
import { AuditEvidencePackage } from "../../../src/entities/AuditEvidencePackage.js";
import { DecisionLogEntry } from "../../../src/entities/DecisionLogEntry.js";
import { AuthorizationRecord } from "../../../src/entities/AuthorizationRecord.js";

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

describe("exportFilingOutputJson", () => {
  it("produces a valid JSON string", () => {
    const fo = makeFilingOutput();
    const json = exportFilingOutputJson(fo);
    const parsed = JSON.parse(json);
    expect(parsed).toBeDefined();
  });

  it("has sorted keys at top level", () => {
    const fo = makeFilingOutput();
    const json = exportFilingOutputJson(fo);
    const keys = Object.keys(JSON.parse(json));
    const sorted = [...keys].sort();
    expect(keys).toEqual(sorted);
  });

  it("has sorted keys at nested levels", () => {
    const fo = makeFilingOutput();
    const json = exportFilingOutputJson(fo);
    const parsed = JSON.parse(json);
    const computedKeys = Object.keys(parsed.computed_values);
    expect(computedKeys).toEqual([...computedKeys].sort());
  });

  it("has no formatting whitespace (compact JSON)", () => {
    const fo = makeFilingOutput();
    const json = exportFilingOutputJson(fo);
    expect(json).not.toContain("\n");
    expect(json).not.toContain("\t");
    expect(json).not.toContain(": ");
  });

  it("preserves integrity_hash exactly", () => {
    const fo = makeFilingOutput();
    const json = exportFilingOutputJson(fo);
    const parsed = JSON.parse(json);
    expect(parsed.integrity_hash).toBe("a".repeat(64));
  });

  it("is deterministic: identical input produces identical output", () => {
    const fo = makeFilingOutput();
    const json1 = exportFilingOutputJson(fo);
    const json2 = exportFilingOutputJson(fo);
    expect(json1).toBe(json2);
  });

  it("contains all FilingOutput fields", () => {
    const fo = makeFilingOutput();
    const json = exportFilingOutputJson(fo);
    const parsed = JSON.parse(json);
    expect(parsed.filing_id).toBe("FO-001");
    expect(parsed.declaration_id).toBe("PD-001");
    expect(parsed.reporting_period_start).toBe("2025-01-01");
    expect(parsed.reporting_period_end).toBe("2025-12-31");
    expect(parsed.calculation_run_id).toBe("CR-001");
    expect(parsed.eu_reference_dataset_id).toBe("EU-CBAM-Annex-I");
    expect(parsed.eu_reference_as_of_date).toBe("2025-01-01");
    expect(parsed.created_at).toBe("2025-06-15T12:00:00Z");
    expect(parsed.supersedes_record_id).toBeNull();
    expect(parsed.superseded_at).toBeNull();
  });
});

describe("exportAuditPackageJson", () => {
  it("produces a valid JSON string", () => {
    const aep = makeAuditPackage();
    const json = exportAuditPackageJson(aep);
    const parsed = JSON.parse(json);
    expect(parsed).toBeDefined();
  });

  it("has sorted keys at top level", () => {
    const aep = makeAuditPackage();
    const json = exportAuditPackageJson(aep);
    const keys = Object.keys(JSON.parse(json));
    const sorted = [...keys].sort();
    expect(keys).toEqual(sorted);
  });

  it("has sorted keys in nested decision_log_entries", () => {
    const aep = makeAuditPackage();
    const json = exportAuditPackageJson(aep);
    const parsed = JSON.parse(json);
    const entryKeys = Object.keys(parsed.decision_log_entries[0]);
    expect(entryKeys).toEqual([...entryKeys].sort());
  });

  it("preserves integrity_hash exactly", () => {
    const aep = makeAuditPackage();
    const json = exportAuditPackageJson(aep);
    const parsed = JSON.parse(json);
    expect(parsed.integrity_hash).toBe("b".repeat(64));
  });

  it("is deterministic: identical input produces identical output", () => {
    const aep = makeAuditPackage();
    const json1 = exportAuditPackageJson(aep);
    const json2 = exportAuditPackageJson(aep);
    expect(json1).toBe(json2);
  });

  it("contains all AuditEvidencePackage fields", () => {
    const aep = makeAuditPackage();
    const json = exportAuditPackageJson(aep);
    const parsed = JSON.parse(json);
    expect(parsed.package_id).toBe("AEP-001");
    expect(parsed.filing_output_id).toBe("FO-001");
    expect(parsed.calculation_run_id).toBe("CR-001");
    expect(parsed.emissions_data_record_ids).toEqual(["EDR-001"]);
    expect(parsed.methodology_ids).toEqual(["METH-001"]);
    expect(parsed.assumption_ids).toEqual(["ASM-001"]);
    expect(parsed.created_at).toBe("2025-06-15T12:00:00Z");
  });
});

describe("exportCombinedJson", () => {
  it("produces a valid JSON string wrapping both artifacts", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const json = exportCombinedJson(fo, aep);
    const parsed = JSON.parse(json);
    expect(parsed.filing_output).toBeDefined();
    expect(parsed.audit_evidence_package).toBeDefined();
  });

  it("has sorted keys", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const json = exportCombinedJson(fo, aep);
    const keys = Object.keys(JSON.parse(json));
    const sorted = [...keys].sort();
    expect(keys).toEqual(sorted);
  });

  it("preserves integrity_hash on both artifacts", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const json = exportCombinedJson(fo, aep);
    const parsed = JSON.parse(json);
    expect(parsed.filing_output.integrity_hash).toBe("a".repeat(64));
    expect(parsed.audit_evidence_package.integrity_hash).toBe("b".repeat(64));
  });

  it("is deterministic", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const json1 = exportCombinedJson(fo, aep);
    const json2 = exportCombinedJson(fo, aep);
    expect(json1).toBe(json2);
  });
});
