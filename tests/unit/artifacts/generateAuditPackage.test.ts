import { describe, it, expect } from "vitest";
import { generateAuditPackage } from "../../../src/artifacts/generateAuditPackage.js";
import type { AuditPackageInput } from "../../../src/artifacts/types.js";
import { FilingOutput } from "../../../src/entities/FilingOutput.js";
import { CalculationRun, ArithmeticStepRecord } from "../../../src/entities/CalculationRun.js";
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
    computed_values: { record_EDR_aaa1_result: "1850.0000 kgCO2e" },
    eu_reference_dataset_id: "EU-CBAM-Annex-I",
    eu_reference_as_of_date: "2025-01-01",
    created_at: "2025-06-15T12:00:00Z",
    integrity_hash: "a".repeat(64),
    supersedes_record_id: null,
    superseded_at: null,
  });
}

function makeCalculationRun(): CalculationRun {
  return new CalculationRun({
    calculation_id: "CR-001" as `CR-${string}`,
    emissions_data_record_ids: ["EDR-aaa1", "EDR-aaa2"],
    methodology_id: "METH-001",
    assumption_ids: ["ASM-001", "ASM-002"],
    input_values: { activity_data: "1000.0000 kg" },
    arithmetic_steps: [
      new ArithmeticStepRecord({
        step: 1,
        expression: "activity_data × emission_factor",
        inputs: { activity_data: "1000.0000 kg", emission_factor: "1.8500 kgCO2e/kg" },
        result: "1850.0000 kgCO2e",
      }),
    ],
    output_values: { record_EDR_aaa1_result: "1850.0000 kgCO2e" },
    created_at: "2025-06-15T10:00:00Z",
    supersedes_record_id: null,
    superseded_at: null,
  });
}

function makeDecisionLogEntry(): DecisionLogEntry {
  return new DecisionLogEntry({
    log_id: "DLE-001" as `DLE-${string}`,
    actor_role: "Importer",
    action_type: "data_entry",
    action_description: "Entered emissions data",
    justification_text: null,
    entity_reference_id: "EDR-aaa1",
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

function makeOverrideJustification(): OverrideJustificationRecord {
  return {
    override_id: "OVR-001",
    actor_role: "CFO",
    justification_text: "Proceeding with estimated data",
    target_entity_id: "FO-001",
    target_entity_type: "FilingOutput",
    timestamp: "2025-06-15T11:30:00Z",
  };
}

function makeAuditInput(overrides?: Partial<AuditPackageInput>): AuditPackageInput {
  return {
    filing_output: makeFilingOutput(),
    calculation_run: makeCalculationRun(),
    package_id: "AEP-001" as `AEP-${string}`,
    created_at: "2025-06-15T13:00:00Z",
    decision_log_entries: [makeDecisionLogEntry()],
    authorization_records: [makeAuthorizationRecord()],
    override_justifications: [makeOverrideJustification()],
    ...overrides,
  };
}

describe("generateAuditPackage", () => {
  it("produces deterministic output with identical integrity_hash", () => {
    const input = makeAuditInput();
    const result1 = generateAuditPackage(input);
    const result2 = generateAuditPackage(input);

    expect(result1).toEqual(result2);
    expect(result1.integrity_hash).toBe(result2.integrity_hash);
  });

  it("references correct filing_output_id from FilingOutput", () => {
    const input = makeAuditInput();
    const result = generateAuditPackage(input);

    expect(result.filing_output_id).toBe(input.filing_output.filing_id);
  });

  it("references correct calculation_run_id from CalculationRun", () => {
    const input = makeAuditInput();
    const result = generateAuditPackage(input);

    expect(result.calculation_run_id).toBe(input.calculation_run.calculation_id);
  });

  it("includes correct emissions_data_record_ids from CalculationRun", () => {
    const input = makeAuditInput();
    const result = generateAuditPackage(input);

    expect(result.emissions_data_record_ids).toEqual(
      input.calculation_run.emissions_data_record_ids,
    );
  });

  it("includes all governance records unmodified", () => {
    const input = makeAuditInput();
    const result = generateAuditPackage(input);

    expect(result.decision_log_entries).toHaveLength(1);
    expect(result.decision_log_entries[0].log_id).toBe("DLE-001");
    expect(result.authorization_records).toHaveLength(1);
    expect(result.authorization_records[0].authorization_id).toBe("AUTH-001");
    expect(result.override_justifications).toHaveLength(1);
    expect(result.override_justifications[0].override_id).toBe("OVR-001");
  });

  it("produces a 64-character lowercase hex integrity_hash", () => {
    const input = makeAuditInput();
    const result = generateAuditPackage(input);

    expect(result.integrity_hash).toHaveLength(64);
    expect(result.integrity_hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("produces different hashes for different inputs", () => {
    const input1 = makeAuditInput();
    const input2 = makeAuditInput({
      decision_log_entries: [],
    });
    const result1 = generateAuditPackage(input1);
    const result2 = generateAuditPackage(input2);

    expect(result1.integrity_hash).not.toBe(result2.integrity_hash);
  });

  it("includes methodology_ids from CalculationRun", () => {
    const input = makeAuditInput();
    const result = generateAuditPackage(input);

    expect(result.methodology_ids).toEqual(["METH-001"]);
  });

  it("includes assumption_ids from CalculationRun", () => {
    const input = makeAuditInput();
    const result = generateAuditPackage(input);

    expect(result.assumption_ids).toEqual(["ASM-001", "ASM-002"]);
  });

  it("contains no compliance assertion or evaluation fields", () => {
    const input = makeAuditInput();
    const result = generateAuditPackage(input);
    const keys = Object.keys(result);

    expect(keys).not.toContain("compliance_status");
    expect(keys).not.toContain("pass_fail");
    expect(keys).not.toContain("score");
    expect(keys).not.toContain("validation_result");
    expect(keys).not.toContain("evaluation");
  });
});
