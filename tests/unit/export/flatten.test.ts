import { describe, it, expect } from "vitest";
import {
  flattenFilingOutput,
  flattenAuditPackage,
  flattenSubEntity,
} from "../../../src/export/flatten.js";
import {
  serializeFilingOutput,
  serializeAuditPackage,
} from "../../../src/export/serialize.js";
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
    computed_values: { total_emissions: "1850.0000 kgCO2e", net_cost: "1250.00 EUR" },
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
    emissions_data_record_ids: ["EDR-001", "EDR-002"],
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
    assumption_ids: ["ASM-001", "ASM-002"],
    created_at: "2025-06-15T12:00:00Z",
    integrity_hash: "b".repeat(64),
  });
}

describe("flattenFilingOutput", () => {
  it("produces correct flat keys for scalar fields", () => {
    const fo = makeFilingOutput();
    const serialized = serializeFilingOutput(fo);
    const flat = flattenFilingOutput(serialized);
    expect(flat["filing_id"]).toBe("FO-001");
    expect(flat["declaration_id"]).toBe("PD-001");
    expect(flat["reporting_period_start"]).toBe("2025-01-01");
    expect(flat["reporting_period_end"]).toBe("2025-12-31");
    expect(flat["calculation_run_id"]).toBe("CR-001");
    expect(flat["eu_reference_dataset_id"]).toBe("EU-CBAM-Annex-I");
    expect(flat["eu_reference_as_of_date"]).toBe("2025-01-01");
    expect(flat["created_at"]).toBe("2025-06-15T12:00:00Z");
    expect(flat["integrity_hash"]).toBe("a".repeat(64));
  });

  it("explodes computed_values into computed_values.<key> columns", () => {
    const fo = makeFilingOutput();
    const serialized = serializeFilingOutput(fo);
    const flat = flattenFilingOutput(serialized);
    expect(flat["computed_values.net_cost"]).toBe("1250.00 EUR");
    expect(flat["computed_values.total_emissions"]).toBe("1850.0000 kgCO2e");
    expect(Object.keys(flat).find((k) => k === "computed_values")).toBeUndefined();
  });

  it("converts null to empty string", () => {
    const fo = makeFilingOutput();
    const serialized = serializeFilingOutput(fo);
    const flat = flattenFilingOutput(serialized);
    expect(flat["supersedes_record_id"]).toBe("");
    expect(flat["superseded_at"]).toBe("");
  });

  it("is deterministic: same input produces same output", () => {
    const fo = makeFilingOutput();
    const serialized = serializeFilingOutput(fo);
    const flat1 = flattenFilingOutput(serialized);
    const flat2 = flattenFilingOutput(serialized);
    expect(JSON.stringify(flat1)).toBe(JSON.stringify(flat2));
  });

  it("has alphabetically sorted keys", () => {
    const fo = makeFilingOutput();
    const serialized = serializeFilingOutput(fo);
    const flat = flattenFilingOutput(serialized);
    const keys = Object.keys(flat);
    expect(keys).toEqual([...keys].sort());
  });
});

describe("flattenAuditPackage", () => {
  it("produces correct scalar fields", () => {
    const aep = makeAuditPackage();
    const serialized = serializeAuditPackage(aep);
    const flat = flattenAuditPackage(serialized);
    expect(flat["package_id"]).toBe("AEP-001");
    expect(flat["filing_output_id"]).toBe("FO-001");
    expect(flat["calculation_run_id"]).toBe("CR-001");
    expect(flat["created_at"]).toBe("2025-06-15T12:00:00Z");
    expect(flat["integrity_hash"]).toBe("b".repeat(64));
  });

  it("pipe-delimits emissions_data_record_ids", () => {
    const aep = makeAuditPackage();
    const serialized = serializeAuditPackage(aep);
    const flat = flattenAuditPackage(serialized);
    expect(flat["emissions_data_record_ids"]).toBe("EDR-001|EDR-002");
  });

  it("pipe-delimits methodology_ids", () => {
    const aep = makeAuditPackage();
    const serialized = serializeAuditPackage(aep);
    const flat = flattenAuditPackage(serialized);
    expect(flat["methodology_ids"]).toBe("METH-001");
  });

  it("pipe-delimits assumption_ids", () => {
    const aep = makeAuditPackage();
    const serialized = serializeAuditPackage(aep);
    const flat = flattenAuditPackage(serialized);
    expect(flat["assumption_ids"]).toBe("ASM-001|ASM-002");
  });

  it("excludes arrays of objects (decision_log_entries, authorization_records, override_justifications)", () => {
    const aep = makeAuditPackage();
    const serialized = serializeAuditPackage(aep);
    const flat = flattenAuditPackage(serialized);
    expect(Object.keys(flat)).not.toContain("decision_log_entries");
    expect(Object.keys(flat)).not.toContain("authorization_records");
    expect(Object.keys(flat)).not.toContain("override_justifications");
  });

  it("has alphabetically sorted keys", () => {
    const aep = makeAuditPackage();
    const serialized = serializeAuditPackage(aep);
    const flat = flattenAuditPackage(serialized);
    const keys = Object.keys(flat);
    expect(keys).toEqual([...keys].sort());
  });
});

describe("flattenSubEntity", () => {
  it("flattens a plain record with sorted keys", () => {
    const record = { z: "last", a: "first", m: "middle" };
    const flat = flattenSubEntity(record);
    const keys = Object.keys(flat);
    expect(keys).toEqual(["a", "m", "z"]);
    expect(flat["a"]).toBe("first");
    expect(flat["m"]).toBe("middle");
    expect(flat["z"]).toBe("last");
  });

  it("converts null to empty string", () => {
    const record = { key: null };
    const flat = flattenSubEntity(record as Record<string, unknown>);
    expect(flat["key"]).toBe("");
  });
});
