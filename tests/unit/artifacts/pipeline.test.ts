import { describe, it, expect } from "vitest";
import { generateDeclaration } from "../../../src/artifacts/generateDeclaration.js";
import { generateFilingOutput } from "../../../src/artifacts/generateFilingOutput.js";
import { generateAuditPackage } from "../../../src/artifacts/generateAuditPackage.js";
import type { DeclarationInput, FilingOutputInput, AuditPackageInput } from "../../../src/artifacts/types.js";
import { CalculationRun, ArithmeticStepRecord } from "../../../src/entities/CalculationRun.js";
import { DecisionLogEntry } from "../../../src/entities/DecisionLogEntry.js";
import { AuthorizationRecord } from "../../../src/entities/AuthorizationRecord.js";
import { OverrideJustificationRecord } from "../../../src/entities/OverrideJustificationRecord.js";

function makeCalculationRun(): CalculationRun {
  return new CalculationRun({
    calculation_id: "CR-pipeline-001" as `CR-${string}`,
    emissions_data_record_ids: ["EDR-pipe-aaa1", "EDR-pipe-aaa2"],
    methodology_id: "METH-pipe-001",
    assumption_ids: ["ASM-pipe-001"],
    input_values: {
      record_EDR_pipe_aaa1_activity_data: "1000.0000 kg",
      record_EDR_pipe_aaa1_emission_factor: "1.8500 kgCO2e/kg",
      record_EDR_pipe_aaa2_activity_data: "500.0000 tonnes",
      record_EDR_pipe_aaa2_emission_factor: "2.5000 kgCO2e/tonne",
    },
    arithmetic_steps: [
      new ArithmeticStepRecord({
        step: 1,
        expression: "activity_data × emission_factor",
        inputs: { activity_data: "1000.0000 kg", emission_factor: "1.8500 kgCO2e/kg" },
        result: "1850.0000 kgCO2e",
      }),
      new ArithmeticStepRecord({
        step: 2,
        expression: "activity_data × emission_factor",
        inputs: { activity_data: "500.0000 tonnes", emission_factor: "2.5000 kgCO2e/tonne" },
        result: "1250.0000 kgCO2e",
      }),
    ],
    output_values: {
      record_EDR_pipe_aaa1_result: "1850.0000 kgCO2e",
      record_EDR_pipe_aaa2_result: "1250.0000 kgCO2e",
    },
    created_at: "2025-06-15T10:00:00Z",
    supersedes_record_id: null,
    superseded_at: null,
  });
}

function makeDecisionLogEntry(id: string): DecisionLogEntry {
  return new DecisionLogEntry({
    log_id: id as `DLE-${string}`,
    actor_role: "Importer",
    action_type: "data_entry",
    action_description: "Entered emissions data",
    justification_text: null,
    entity_reference_id: "EDR-pipe-aaa1",
    entity_reference_type: "EmissionsDataRecord",
    timestamp: "2025-06-15T09:00:00Z",
  });
}

function makeAuthorizationRecord(): AuthorizationRecord {
  return new AuthorizationRecord({
    authorization_id: "AUTH-pipe-001" as `AUTH-${string}`,
    actor_role: "CFO",
    action_type: "sign_off",
    target_entity_id: "FO-pipe-001",
    target_entity_type: "FilingOutput",
    timestamp: "2025-06-15T11:00:00Z",
  });
}

function makeOverrideJustification(): OverrideJustificationRecord {
  return new OverrideJustificationRecord({
    override_id: "OVR-pipe-001" as `OVR-${string}`,
    actor_role: "CFO",
    justification_text: "Proceeding with estimated data",
    target_entity_id: "FO-pipe-001",
    target_entity_type: "FilingOutput",
    timestamp: "2025-06-15T11:30:00Z",
  });
}

function runPipeline() {
  const calcRun = makeCalculationRun();

  const declInput: DeclarationInput = {
    calculation_run: calcRun,
    declaration_id: "PD-pipe-001" as `PD-${string}`,
    created_at: "2025-06-15T11:00:00Z",
    importer_id: "IMP-001",
    product_category: "cement",
    methodology_summary: "Direct measurement methodology",
    assumptions_summary: ["Assumed default values for missing data"],
  };
  const declaration = generateDeclaration(declInput);

  const filingInput: FilingOutputInput = {
    declaration,
    filing_id: "FO-pipe-001" as `FO-${string}`,
    created_at: "2025-06-15T12:00:00Z",
    reporting_period_start: "2025-01-01",
    reporting_period_end: "2025-12-31",
    eu_reference_dataset_id: "EU-CBAM-Annex-I",
    eu_reference_as_of_date: "2025-01-01",
    supersedes_record_id: null,
    superseded_at: null,
  };
  const filing = generateFilingOutput(filingInput);

  const auditInput: AuditPackageInput = {
    filing_output: filing,
    calculation_run: calcRun,
    package_id: "AEP-pipe-001" as `AEP-${string}`,
    created_at: "2025-06-15T13:00:00Z",
    decision_log_entries: [
      makeDecisionLogEntry("DLE-pipe-001"),
      makeDecisionLogEntry("DLE-pipe-002"),
    ],
    authorization_records: [makeAuthorizationRecord()],
    override_justifications: [makeOverrideJustification()],
  };
  const auditPackage = generateAuditPackage(auditInput);

  return { calcRun, declaration, filing, auditPackage };
}

describe("full pipeline", () => {
  it("produces consistent ID references across all artifacts", () => {
    const { calcRun, declaration, filing, auditPackage } = runPipeline();

    expect(declaration.calculation_run_id).toBe(calcRun.calculation_id);
    expect(filing.declaration_id).toBe(declaration.declaration_id);
    expect(filing.calculation_run_id).toBe(calcRun.calculation_id);
    expect(auditPackage.filing_output_id).toBe(filing.filing_id);
    expect(auditPackage.calculation_run_id).toBe(calcRun.calculation_id);
    expect(auditPackage.emissions_data_record_ids).toEqual(
      calcRun.emissions_data_record_ids,
    );
  });

  it("preserves computed values end-to-end without recomputation", () => {
    const { calcRun, declaration, filing, auditPackage } = runPipeline();

    expect(declaration.computed_outputs).toEqual(calcRun.output_values);
    expect(filing.computed_values).toEqual(calcRun.output_values);
    expect(filing.computed_values).toEqual(declaration.computed_outputs);
  });

  it("produces valid integrity hashes on FilingOutput and AuditEvidencePackage", () => {
    const { filing, auditPackage } = runPipeline();

    expect(filing.integrity_hash).toHaveLength(64);
    expect(filing.integrity_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(auditPackage.integrity_hash).toHaveLength(64);
    expect(auditPackage.integrity_hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("is fully deterministic: running pipeline twice produces identical outputs", () => {
    const run1 = runPipeline();
    const run2 = runPipeline();

    expect(run1.declaration).toEqual(run2.declaration);
    expect(run1.filing).toEqual(run2.filing);
    expect(run1.filing.integrity_hash).toBe(run2.filing.integrity_hash);
    expect(run1.auditPackage).toEqual(run2.auditPackage);
    expect(run1.auditPackage.integrity_hash).toBe(run2.auditPackage.integrity_hash);
  });
});
