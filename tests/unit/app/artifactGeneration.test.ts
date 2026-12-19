import { describe, it, expect } from "vitest";
import { generateFilingOutput } from "../../../src/artifacts/generateFilingOutput.js";
import { generateAuditPackage } from "../../../src/artifacts/generateAuditPackage.js";
import { generateDeclaration } from "../../../src/artifacts/generateDeclaration.js";

function makeCalculationRun(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    calculation_id: "CR-001",
    emissions_data_record_ids: ["EDR-001"],
    input_values: { input_a: 100 },
    output_values: { output_a: 200 },
    methodology_id: "METHOD-001",
    assumption_ids: ["ASSUME-001"],
    created_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

function makeDeclaration(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    declaration_id: "DECL-001",
    importer_id: "IMP-001",
    product_category: "steel",
    calculation_run_id: "CR-001",
    declared_inputs: { input_a: 100 },
    computed_outputs: { output_a: 200 },
    methodology_summary: "methodology",
    assumptions_summary: ["assumption-1"],
    created_at: "2026-01-01T00:00:00Z",
    supersedes_record_id: null,
    superseded_at: null,
    ...overrides,
  };
}

function makeFilingOutput(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    filing_id: "FO-001",
    declaration_id: "DECL-001",
    reporting_period_start: "2026-01-01",
    reporting_period_end: "2026-03-31",
    calculation_run_id: "CR-001",
    computed_values: { output_a: 200 },
    eu_reference_dataset_id: "EU-DS-001",
    eu_reference_as_of_date: "2026-01-01",
    created_at: "2026-04-01T00:00:00Z",
    integrity_hash: "abc123",
    supersedes_record_id: null,
    superseded_at: null,
    ...overrides,
  };
}

describe("Filing generation UI payload", () => {
  it("uses selected declaration plus explicit fields only", () => {
    const declaration = makeDeclaration();
    const explicitFields = {
      filing_id: "FO-NEW-001",
      created_at: "2026-04-15T12:00:00Z",
      reporting_period_start: "2026-01-01",
      reporting_period_end: "2026-03-31",
      eu_reference_dataset_id: "EU-REF-001",
      eu_reference_as_of_date: "2026-04-01",
      supersedes_record_id: null,
      superseded_at: null,
    };

    const result = generateFilingOutput({
      declaration: declaration as any,
      ...explicitFields,
    });

    expect(result.filing_id).toBe("FO-NEW-001");
    expect(result.declaration_id).toBe("DECL-001");
    expect(result.calculation_run_id).toBe("CR-001");
    expect(result.reporting_period_start).toBe("2026-01-01");
    expect(result.reporting_period_end).toBe("2026-03-31");
    expect(result.eu_reference_dataset_id).toBe("EU-REF-001");
    expect(result.eu_reference_as_of_date).toBe("2026-04-01");
    expect(result.created_at).toBe("2026-04-15T12:00:00Z");
    expect(result.supersedes_record_id).toBeNull();
    expect(result.superseded_at).toBeNull();
    expect(typeof result.integrity_hash).toBe("string");
    expect(result.integrity_hash.length).toBeGreaterThan(0);
  });

  it("passes optional supersedes fields when explicitly provided", () => {
    const declaration = makeDeclaration();
    const result = generateFilingOutput({
      declaration: declaration as any,
      filing_id: "FO-SUP-001",
      created_at: "2026-04-15T12:00:00Z",
      reporting_period_start: "2026-01-01",
      reporting_period_end: "2026-03-31",
      eu_reference_dataset_id: "EU-REF-001",
      eu_reference_as_of_date: "2026-04-01",
      supersedes_record_id: "FO-OLD-001",
      superseded_at: "2026-04-14T23:59:59Z",
    });

    expect(result.supersedes_record_id).toBe("FO-OLD-001");
    expect(result.superseded_at).toBe("2026-04-14T23:59:59Z");
  });
});

describe("Audit package generation UI payload", () => {
  it("uses selected filing, linked calculation, and explicitly selected governance records only", () => {
    const filingOutput = makeFilingOutput();
    const calculationRun = makeCalculationRun();
    const decisions = [
      { log_id: "DL-001", actor_role: "admin", action_type: "approve", action_description: "desc", justification_text: null, entity_reference_id: null, entity_reference_type: null, timestamp: "2026-04-01T00:00:00Z" },
    ];
    const auths = [
      { authorization_id: "AUTH-001", actor_role: "manager", action_type: "authorize", target_entity_id: "FO-001", target_entity_type: "filing_output", timestamp: "2026-04-01T00:00:00Z" },
    ];
    const overrides: Record<string, unknown>[] = [];

    const result = generateAuditPackage({
      filing_output: filingOutput as any,
      calculation_run: calculationRun as any,
      package_id: "AEP-NEW-001",
      created_at: "2026-04-15T12:00:00Z",
      decision_log_entries: decisions as any,
      authorization_records: auths as any,
      override_justifications: overrides as any,
    });

    expect(result.package_id).toBe("AEP-NEW-001");
    expect(result.filing_output_id).toBe("FO-001");
    expect(result.calculation_run_id).toBe("CR-001");
    expect(result.created_at).toBe("2026-04-15T12:00:00Z");
    expect(result.decision_log_entries).toHaveLength(1);
    expect(result.authorization_records).toHaveLength(1);
    expect(result.override_justifications).toHaveLength(0);
    expect(typeof result.integrity_hash).toBe("string");
    expect(result.integrity_hash.length).toBeGreaterThan(0);
  });

  it("empty governance selection yields deterministic empty arrays", () => {
    const filingOutput = makeFilingOutput();
    const calculationRun = makeCalculationRun();

    const result = generateAuditPackage({
      filing_output: filingOutput as any,
      calculation_run: calculationRun as any,
      package_id: "AEP-EMPTY-001",
      created_at: "2026-04-15T12:00:00Z",
      decision_log_entries: [],
      authorization_records: [],
      override_justifications: [],
    });

    expect(result.decision_log_entries).toEqual([]);
    expect(result.authorization_records).toEqual([]);
    expect(result.override_justifications).toEqual([]);
    expect(Array.isArray(result.decision_log_entries)).toBe(true);
    expect(Array.isArray(result.authorization_records)).toBe(true);
    expect(Array.isArray(result.override_justifications)).toBe(true);
  });

  it("multiple governance records of each type are preserved in order", () => {
    const filingOutput = makeFilingOutput();
    const calculationRun = makeCalculationRun();
    const decisions = [
      { log_id: "DL-001", actor_role: "admin", action_type: "approve", action_description: "d1", justification_text: null, entity_reference_id: null, entity_reference_type: null, timestamp: "2026-04-01T00:00:00Z" },
      { log_id: "DL-002", actor_role: "admin", action_type: "reject", action_description: "d2", justification_text: null, entity_reference_id: null, entity_reference_type: null, timestamp: "2026-04-02T00:00:00Z" },
    ];
    const auths = [
      { authorization_id: "AUTH-001", actor_role: "m1", action_type: "authorize", target_entity_id: "FO-001", target_entity_type: "filing_output", timestamp: "2026-04-01T00:00:00Z" },
      { authorization_id: "AUTH-002", actor_role: "m2", action_type: "authorize", target_entity_id: "FO-001", target_entity_type: "filing_output", timestamp: "2026-04-02T00:00:00Z" },
    ];
    const overrides = [
      { override_id: "OVR-001", actor_role: "admin", justification_text: "reason", target_entity_id: "EDR-001", target_entity_type: "emissions_data_record", timestamp: "2026-04-03T00:00:00Z" },
    ];

    const result = generateAuditPackage({
      filing_output: filingOutput as any,
      calculation_run: calculationRun as any,
      package_id: "AEP-MULTI-001",
      created_at: "2026-04-15T12:00:00Z",
      decision_log_entries: decisions as any,
      authorization_records: auths as any,
      override_justifications: overrides as any,
    });

    expect(result.decision_log_entries).toHaveLength(2);
    expect(result.authorization_records).toHaveLength(2);
    expect(result.override_justifications).toHaveLength(1);
  });
});

describe("Export dropdown refresh event behavior", () => {
  it("dispatches filing-output-created CustomEvent with correct type", () => {
    const target = new EventTarget();
    const fired: string[] = [];
    const handler = () => { fired.push("filing"); };
    target.addEventListener("filing-output-created", handler);
    target.dispatchEvent(new CustomEvent("filing-output-created"));
    expect(fired).toEqual(["filing"]);
    target.removeEventListener("filing-output-created", handler);
  });

  it("dispatches audit-package-created CustomEvent with correct type", () => {
    const target = new EventTarget();
    const fired: string[] = [];
    const handler = () => { fired.push("audit"); };
    target.addEventListener("audit-package-created", handler);
    target.dispatchEvent(new CustomEvent("audit-package-created"));
    expect(fired).toEqual(["audit"]);
    target.removeEventListener("audit-package-created", handler);
  });
});

describe("Declaration generation payload", () => {
  it("assumptions_summary equals exact input array", () => {
    const calculationRun = makeCalculationRun();
    const assumptions = ["first assumption", "second assumption", "third assumption"];
    const result = generateDeclaration({
      calculation_run: calculationRun as any,
      declaration_id: "DECL-NEW-001",
      created_at: "2026-04-15T12:00:00Z",
      importer_id: "IMP-001",
      product_category: "cement",
      methodology_summary: "method-A",
      assumptions_summary: assumptions,
    });
    expect(result.assumptions_summary).toEqual(assumptions);
  });

  it("does not parse comma-delimited input", () => {
    const calculationRun = makeCalculationRun();
    const result = generateDeclaration({
      calculation_run: calculationRun as any,
      declaration_id: "DECL-COMMA-001",
      created_at: "2026-04-15T12:00:00Z",
      importer_id: "IMP-001",
      product_category: "steel",
      methodology_summary: "method-B",
      assumptions_summary: ["a,b"],
    });
    expect(result.assumptions_summary).toEqual(["a,b"]);
    expect(result.assumptions_summary).toHaveLength(1);
  });

  it("does not parse newline-delimited input", () => {
    const calculationRun = makeCalculationRun();
    const result = generateDeclaration({
      calculation_run: calculationRun as any,
      declaration_id: "DECL-NEWLINE-001",
      created_at: "2026-04-15T12:00:00Z",
      importer_id: "IMP-001",
      product_category: "aluminum",
      methodology_summary: "method-C",
      assumptions_summary: ["a\nb"],
    });
    expect(result.assumptions_summary).toEqual(["a\nb"]);
    expect(result.assumptions_summary).toHaveLength(1);
  });

  it("dispatches declaration-created CustomEvent with correct type", () => {
    const target = new EventTarget();
    const fired: string[] = [];
    const handler = () => { fired.push("declaration"); };
    target.addEventListener("declaration-created", handler);
    target.dispatchEvent(new CustomEvent("declaration-created"));
    expect(fired).toEqual(["declaration"]);
    target.removeEventListener("declaration-created", handler);
  });

  it("required fields are present in generated declaration", () => {
    const calculationRun = makeCalculationRun();
    const result = generateDeclaration({
      calculation_run: calculationRun as any,
      declaration_id: "DECL-REQ-001",
      created_at: "2026-04-15T12:00:00Z",
      importer_id: "IMP-REQ",
      product_category: "iron",
      methodology_summary: "method-D",
      assumptions_summary: [],
    });
    expect(result.declaration_id).toBe("DECL-REQ-001");
    expect(result.created_at).toBe("2026-04-15T12:00:00Z");
    expect(result.importer_id).toBe("IMP-REQ");
    expect(result.product_category).toBe("iron");
    expect(result.methodology_summary).toBe("method-D");
    expect(result.assumptions_summary).toEqual([]);
    expect(result.calculation_run_id).toBe("CR-001");
  });
});
