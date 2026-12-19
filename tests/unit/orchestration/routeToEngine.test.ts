import { describe, it, expect, beforeEach } from "vitest";
import { routeCreateEDR, routeCalculate, routeGenerateDeclaration, routeGenerateFiling, routeGenerateAuditPackage, routeExport, routeRecordDecision, routeRecordAuthorization, routeRecordOverride } from "../../../src/orchestration/routeToEngine.js";
import { runFullPipeline } from "../../../src/orchestration/runFullPipeline.js";
import type { FullPipelineInput } from "../../../src/orchestration/types.js";

const TEST_EDR_ID = "EDR-00000000000000000000000000000000" as const;
const TEST_EDR_ID_2 = "EDR-11111111111111111111111111111111" as const;
const TEST_CR_ID = "CR-00000000000000000000000000000000" as const;
const TEST_PD_ID = "PD-00000000000000000000000000000000" as const;
const TEST_FO_ID = "FO-00000000000000000000000000000000" as const;
const TEST_AEP_ID = "AEP-00000000000000000000000000000000" as const;
const TEST_DLE_ID = "DLE-00000000000000000000000000000000" as const;
const TEST_AUTH_ID = "AUTH-00000000000000000000000000000000" as const;
const TEST_OVR_ID = "OVR-00000000000000000000000000000000" as const;
const TEST_TIMESTAMP = "2025-06-15T10:00:00Z";

describe("routeCreateEDR", () => {
  it("routes explicit inputs to EmissionsDataRecord constructor", () => {
    const edr = routeCreateEDR({
      record_id: TEST_EDR_ID,
      importer_id: "IMP-001",
      supplier_id: "SUP-001",
      declared_value: 1000.0,
      declared_unit: "tonnes",
      declared_source_type: "actual",
      declared_emission_factor: 2.5,
      declared_emission_factor_unit: "tCO2e/t",
      declared_emission_factor_source: "actual",
      declared_result_unit: "tCO2e",
      declaration_timestamp: TEST_TIMESTAMP,
      supersedes_record_id: null,
      superseded_at: null,
    });

    expect(edr.record_id).toBe(TEST_EDR_ID);
    expect(edr.importer_id).toBe("IMP-001");
    expect(edr.supplier_id).toBe("SUP-001");
    expect(edr.declared_value).toBe(1000.0);
    expect(edr.declared_emission_factor).toBe(2.5);
  });

  it("is deterministic: same inputs produce same output", () => {
    const input = {
      record_id: TEST_EDR_ID,
      importer_id: "IMP-001",
      supplier_id: "SUP-001",
      declared_value: 1000.0,
      declared_unit: "tonnes",
      declared_source_type: "actual",
      declared_emission_factor: 2.5,
      declared_emission_factor_unit: "tCO2e/t",
      declared_emission_factor_source: "actual",
      declared_result_unit: "tCO2e",
      declaration_timestamp: TEST_TIMESTAMP,
      supersedes_record_id: null,
      superseded_at: null,
    };

    const result1 = routeCreateEDR(input);
    const result2 = routeCreateEDR(input);

    expect(result1.record_id).toBe(result2.record_id);
    expect(result1.declared_value).toBe(result2.declared_value);
  });
});

describe("routeCalculate", () => {
  it("routes to calculateLiability", () => {
    const edr = routeCreateEDR({
      record_id: TEST_EDR_ID,
      importer_id: "IMP-001",
      supplier_id: "SUP-001",
      declared_value: 1000.0,
      declared_unit: "tonnes",
      declared_source_type: "actual",
      declared_emission_factor: 2.5,
      declared_emission_factor_unit: "tCO2e/t",
      declared_emission_factor_source: "actual",
      declared_result_unit: "tCO2e",
      declaration_timestamp: TEST_TIMESTAMP,
      supersedes_record_id: null,
      superseded_at: null,
    });

    const result = routeCalculate({
      calculation_id: TEST_CR_ID,
      records: [edr],
      created_at: TEST_TIMESTAMP,
      methodology_id: "METH-001",
      assumption_ids: ["ASM-001"],
    });

    expect(result.run.calculation_id).toBe(TEST_CR_ID);
    expect(result.run.emissions_data_record_ids).toEqual([TEST_EDR_ID]);
    expect(result.run.methodology_id).toBe("METH-001");
  });
});

describe("Governance routing", () => {
  it("routeRecordDecision routes to governance.recordDecision", () => {
    const entry = routeRecordDecision({
      log_id: TEST_DLE_ID,
      actor_role: "Importer",
      action_type: "data_entry",
      action_description: "Entered EDR data",
      justification_text: null,
      entity_reference_id: TEST_EDR_ID,
      entity_reference_type: "EmissionsDataRecord",
      timestamp: TEST_TIMESTAMP,
    });

    expect(entry.log_id).toBe(TEST_DLE_ID);
    expect(entry.actor_role).toBe("Importer");
    expect(entry.action_type).toBe("data_entry");
  });

  it("routeRecordAuthorization routes to governance.recordAuthorization", () => {
    const record = routeRecordAuthorization({
      authorization_id: TEST_AUTH_ID,
      actor_role: "CFO",
      action_type: "sign_off",
      target_entity_id: TEST_FO_ID,
      target_entity_type: "FilingOutput",
      timestamp: TEST_TIMESTAMP,
    });

    expect(record.authorization_id).toBe(TEST_AUTH_ID);
    expect(record.actor_role).toBe("CFO");
  });

  it("routeRecordOverride routes to governance.recordOverride", () => {
    const record = routeRecordOverride({
      override_id: TEST_OVR_ID,
      actor_role: "CFO",
      justification_text: "Business requirement",
      target_entity_id: TEST_FO_ID,
      target_entity_type: "FilingOutput",
      timestamp: TEST_TIMESTAMP,
    });

    expect(record.override_id).toBe(TEST_OVR_ID);
    expect(record.justification_text).toBe("Business requirement");
  });
});

describe("runFullPipeline", () => {
  it("executes all pipeline stages sequentially with explicit inputs", () => {
    const input: FullPipelineInput = {
      edr_ids: [TEST_EDR_ID, TEST_EDR_ID_2],
      calculation_id: TEST_CR_ID,
      declaration_id: TEST_PD_ID,
      filing_id: TEST_FO_ID,
      audit_package_id: TEST_AEP_ID,
      edr_entries: [
        {
          importer_id: "IMP-001",
          supplier_id: "SUP-001",
          declared_value: 1000.0,
          declared_unit: "tonnes",
          declared_source_type: "actual",
          declared_emission_factor: 2.5,
          declared_emission_factor_unit: "tCO2e/t",
          declared_emission_factor_source: "actual",
          declared_result_unit: "tCO2e",
          supersedes_record_id: null,
        },
        {
          importer_id: "IMP-001",
          supplier_id: "SUP-002",
          declared_value: 500.0,
          declared_unit: "tonnes",
          declared_source_type: "proxy",
          declared_emission_factor: 3.0,
          declared_emission_factor_unit: "tCO2e/t",
          declared_emission_factor_source: "eu_default",
          declared_result_unit: "tCO2e",
          supersedes_record_id: null,
        },
      ],
      methodology_id: "METH-001",
      assumption_ids: ["ASM-001"],
      importer_id: "IMP-001",
      product_category: "Iron/Steel",
      methodology_summary: "Direct measurement methodology",
      assumptions_summary: ["Proxy data used for SUP-002"],
      reporting_period_start: "2025-01-01",
      reporting_period_end: "2025-12-31",
      eu_reference_dataset_id: "EU-CBAM-Annex-I",
      eu_reference_as_of_date: "2025-01-01",
      supersedes_record_id: null,
      superseded_at: null,
      decision_log_entries: [],
      authorization_records: [],
      override_justifications: [],
      edr_timestamp: TEST_TIMESTAMP,
      calculation_timestamp: TEST_TIMESTAMP,
      declaration_timestamp: TEST_TIMESTAMP,
      filing_timestamp: TEST_TIMESTAMP,
      audit_package_timestamp: TEST_TIMESTAMP,
    };

    const result = runFullPipeline(input);

    expect(result.edrs).toHaveLength(2);
    expect(result.edrs[0].record_id).toBe(TEST_EDR_ID);
    expect(result.edrs[1].record_id).toBe(TEST_EDR_ID_2);
    expect(result.calculation_result.run.calculation_id).toBe(TEST_CR_ID);
    expect(result.declaration.declaration_id).toBe(TEST_PD_ID);
    expect(result.filing_output.filing_id).toBe(TEST_FO_ID);
    expect(result.audit_package.package_id).toBe(TEST_AEP_ID);
    expect(result.export_result.filing_output_json).toBeDefined();
    expect(result.export_result.audit_package_json).toBeDefined();
    expect(result.export_result.combined_json).toBeDefined();
    expect(result.export_result.combined_zip).toBeInstanceOf(Uint8Array);
  });

  it("is deterministic: same explicit inputs produce identical outputs", () => {
    const input: FullPipelineInput = {
      edr_ids: [TEST_EDR_ID],
      calculation_id: TEST_CR_ID,
      declaration_id: TEST_PD_ID,
      filing_id: TEST_FO_ID,
      audit_package_id: TEST_AEP_ID,
      edr_entries: [
        {
          importer_id: "IMP-001",
          supplier_id: "SUP-001",
          declared_value: 1000.0,
          declared_unit: "tonnes",
          declared_source_type: "actual",
          declared_emission_factor: 2.5,
          declared_emission_factor_unit: "tCO2e/t",
          declared_emission_factor_source: "actual",
          declared_result_unit: "tCO2e",
          supersedes_record_id: null,
        },
      ],
      methodology_id: "METH-001",
      assumption_ids: [],
      importer_id: "IMP-001",
      product_category: "Cement",
      methodology_summary: "Methodology",
      assumptions_summary: [],
      reporting_period_start: "2025-01-01",
      reporting_period_end: "2025-12-31",
      eu_reference_dataset_id: "EU-CBAM-Annex-I",
      eu_reference_as_of_date: "2025-01-01",
      supersedes_record_id: null,
      superseded_at: null,
      decision_log_entries: [],
      authorization_records: [],
      override_justifications: [],
      edr_timestamp: TEST_TIMESTAMP,
      calculation_timestamp: TEST_TIMESTAMP,
      declaration_timestamp: TEST_TIMESTAMP,
      filing_timestamp: TEST_TIMESTAMP,
      audit_package_timestamp: TEST_TIMESTAMP,
    };

    const result1 = runFullPipeline(input);
    const result2 = runFullPipeline(input);

    expect(result1.filing_output.integrity_hash).toBe(result2.filing_output.integrity_hash);
    expect(result1.audit_package.integrity_hash).toBe(result2.audit_package.integrity_hash);
    expect(result1.export_result.combined_zip).toEqual(result2.export_result.combined_zip);
  });
});
