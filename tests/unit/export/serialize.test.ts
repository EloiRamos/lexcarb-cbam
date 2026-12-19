import { describe, it, expect } from "vitest";
import {
  serializeFilingOutput,
  serializeAuditPackage,
  serializeDecisionLogEntry,
  serializeAuthorizationRecord,
  serializeOverrideJustificationRecord,
} from "../../../src/export/serialize.js";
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

function makeDecisionLogEntry(): DecisionLogEntry {
  return new DecisionLogEntry({
    log_id: "DLE-001" as `DLE-${string}`,
    actor_role: "Importer",
    action_type: "data_entry",
    action_description: "Entered supplier emissions data",
    justification_text: null,
    entity_reference_id: "EDR-001",
    entity_reference_type: "EmissionsDataRecord",
    timestamp: "2025-06-15T09:00:00Z",
  });
}

function makeAuthorizationRecord(): AuthorizationRecord {
  return new AuthorizationRecord({
    authorization_id: "AUTH-001" as `AUTH-${string}`,
    actor_role: "CFO",
    action_type: "sign_off",
    target_entity_id: "FO-001",
    target_entity_type: "FilingOutput",
    timestamp: "2025-06-15T11:00:00Z",
  });
}

function makeAuditPackage(): AuditEvidencePackage {
  return new AuditEvidencePackage({
    package_id: "AEP-001" as `AEP-${string}`,
    filing_output_id: "FO-001",
    calculation_run_id: "CR-001",
    emissions_data_record_ids: ["EDR-001"],
    decision_log_entries: [makeDecisionLogEntry()],
    authorization_records: [makeAuthorizationRecord()],
    override_justifications: [],
    methodology_ids: ["METH-001"],
    assumption_ids: ["ASM-001"],
    created_at: "2025-06-15T12:00:00Z",
    integrity_hash: "b".repeat(64),
  });
}

describe("serializeDecisionLogEntry", () => {
  it("produces a plain object with all fields", () => {
    const entry = makeDecisionLogEntry();
    const result = serializeDecisionLogEntry(entry);

    expect(result.action_description).toBe("Entered supplier emissions data");
    expect(result.action_type).toBe("data_entry");
    expect(result.actor_role).toBe("Importer");
    expect(result.justification_text).toBeNull();
    expect(result.entity_reference_id).toBe("EDR-001");
    expect(result.entity_reference_type).toBe("EmissionsDataRecord");
    expect(result.log_id).toBe("DLE-001");
    expect(result.timestamp).toBe("2025-06-15T09:00:00Z");
  });

  it("is deterministic: identical input produces identical output", () => {
    const entry = makeDecisionLogEntry();
    const result1 = serializeDecisionLogEntry(entry);
    const result2 = serializeDecisionLogEntry(entry);
    expect(result1).toEqual(result2);
  });

  it("does not mutate the input entity", () => {
    const entry = makeDecisionLogEntry();
    const original = { ...entry };
    serializeDecisionLogEntry(entry);
    expect(entry.action_type).toBe(original.action_type);
    expect(entry.log_id).toBe(original.log_id);
  });
});

describe("serializeAuthorizationRecord", () => {
  it("produces a plain object with all fields", () => {
    const record = makeAuthorizationRecord();
    const result = serializeAuthorizationRecord(record);

    expect(result.authorization_id).toBe("AUTH-001");
    expect(result.actor_role).toBe("CFO");
    expect(result.action_type).toBe("sign_off");
    expect(result.target_entity_id).toBe("FO-001");
    expect(result.target_entity_type).toBe("FilingOutput");
    expect(result.timestamp).toBe("2025-06-15T11:00:00Z");
  });

  it("is deterministic", () => {
    const record = makeAuthorizationRecord();
    expect(serializeAuthorizationRecord(record)).toEqual(
      serializeAuthorizationRecord(record),
    );
  });
});

describe("serializeOverrideJustificationRecord", () => {
  it("produces a plain object with all fields", () => {
    const record = new OverrideJustificationRecord({
      override_id: "OVR-001" as `OVR-${string}`,
      actor_role: "CFO",
      justification_text: "Proceeding with proxy data",
      target_entity_id: "FO-001",
      target_entity_type: "FilingOutput",
      timestamp: "2025-06-15T11:30:00Z",
    });
    const result = serializeOverrideJustificationRecord(record);

    expect(result.override_id).toBe("OVR-001");
    expect(result.actor_role).toBe("CFO");
    expect(result.justification_text).toBe("Proceeding with proxy data");
    expect(result.target_entity_id).toBe("FO-001");
    expect(result.target_entity_type).toBe("FilingOutput");
    expect(result.timestamp).toBe("2025-06-15T11:30:00Z");
  });

  it("is deterministic", () => {
    const record = new OverrideJustificationRecord({
      override_id: "OVR-001" as `OVR-${string}`,
      actor_role: "CFO",
      justification_text: "Test",
      target_entity_id: "FO-001",
      target_entity_type: "FilingOutput",
      timestamp: "2025-06-15T11:30:00Z",
    });
    expect(serializeOverrideJustificationRecord(record)).toEqual(
      serializeOverrideJustificationRecord(record),
    );
  });
});

describe("serializeFilingOutput", () => {
  it("produces a plain object with all fields", () => {
    const fo = makeFilingOutput();
    const result = serializeFilingOutput(fo);

    expect(result.filing_id).toBe("FO-001");
    expect(result.declaration_id).toBe("PD-001");
    expect(result.reporting_period_start).toBe("2025-01-01");
    expect(result.reporting_period_end).toBe("2025-12-31");
    expect(result.calculation_run_id).toBe("CR-001");
    expect(result.computed_values).toEqual({
      total_emissions: "1850.0000 kgCO2e",
    });
    expect(result.eu_reference_dataset_id).toBe("EU-CBAM-Annex-I");
    expect(result.eu_reference_as_of_date).toBe("2025-01-01");
    expect(result.created_at).toBe("2025-06-15T12:00:00Z");
    expect(result.integrity_hash).toBe("a".repeat(64));
    expect(result.supersedes_record_id).toBeNull();
    expect(result.superseded_at).toBeNull();
  });

  it("preserves integrity_hash exactly", () => {
    const fo = makeFilingOutput();
    const result = serializeFilingOutput(fo);
    expect(result.integrity_hash).toBe(fo.integrity_hash);
  });

  it("is deterministic: identical input produces identical output", () => {
    const fo = makeFilingOutput();
    const result1 = serializeFilingOutput(fo);
    const result2 = serializeFilingOutput(fo);
    expect(result1).toEqual(result2);
  });

  it("does not mutate the input entity", () => {
    const fo = makeFilingOutput();
    const originalHash = fo.integrity_hash;
    serializeFilingOutput(fo);
    expect(fo.integrity_hash).toBe(originalHash);
  });
});

describe("serializeAuditPackage", () => {
  it("produces a plain object with all fields", () => {
    const aep = makeAuditPackage();
    const result = serializeAuditPackage(aep);

    expect(result.package_id).toBe("AEP-001");
    expect(result.filing_output_id).toBe("FO-001");
    expect(result.calculation_run_id).toBe("CR-001");
    expect(result.emissions_data_record_ids).toEqual(["EDR-001"]);
    expect(result.methodology_ids).toEqual(["METH-001"]);
    expect(result.assumption_ids).toEqual(["ASM-001"]);
    expect(result.created_at).toBe("2025-06-15T12:00:00Z");
    expect(result.integrity_hash).toBe("b".repeat(64));
  });

  it("serializes nested decision_log_entries recursively", () => {
    const aep = makeAuditPackage();
    const result = serializeAuditPackage(aep);

    const entries = result.decision_log_entries as Record<string, unknown>[];
    expect(entries).toHaveLength(1);
    expect(entries[0]!.log_id).toBe("DLE-001");
    expect(entries[0]!.actor_role).toBe("Importer");
  });

  it("serializes nested authorization_records recursively", () => {
    const aep = makeAuditPackage();
    const result = serializeAuditPackage(aep);

    const records = result.authorization_records as Record<string, unknown>[];
    expect(records).toHaveLength(1);
    expect(records[0]!.authorization_id).toBe("AUTH-001");
  });

  it("preserves empty override_justifications as empty array", () => {
    const aep = makeAuditPackage();
    const result = serializeAuditPackage(aep);
    expect(result.override_justifications).toEqual([]);
  });

  it("preserves integrity_hash exactly", () => {
    const aep = makeAuditPackage();
    const result = serializeAuditPackage(aep);
    expect(result.integrity_hash).toBe(aep.integrity_hash);
  });

  it("is deterministic: identical input produces identical output", () => {
    const aep = makeAuditPackage();
    const result1 = serializeAuditPackage(aep);
    const result2 = serializeAuditPackage(aep);
    expect(result1).toEqual(result2);
  });

  it("does not mutate the input entity", () => {
    const aep = makeAuditPackage();
    const originalPackageId = aep.package_id;
    serializeAuditPackage(aep);
    expect(aep.package_id).toBe(originalPackageId);
  });
});
