import { describe, it, expect } from "vitest";
import { AuditEvidencePackage } from "../../src/entities/AuditEvidencePackage";
import { DecisionLogEntry } from "../../src/entities/DecisionLogEntry";
import { AuthorizationRecord } from "../../src/entities/AuthorizationRecord";

describe("AuditEvidencePackage", () => {
  const decisionLog = new DecisionLogEntry({
    log_id: "DLE-7c9e6679-7425-40de-944b-e07fc1f90ae8" as const,
    actor_role: "Importer",
    action_type: "data_entry",
    action_description: "Entered emissions data for supplier SUP-001",
    justification_text: null,
    entity_reference_id: "EDR-001",
    entity_reference_type: "EmissionsDataRecord",
    timestamp: "2025-06-15T09:00:00Z",
  });

  const authRecord = new AuthorizationRecord({
    authorization_id: "AUTH-550e8400-e29b-41d4-a716-446655440002" as const,
    actor_role: "CFO",
    action_type: "sign_off",
    target_entity_id: "FO-001",
    target_entity_type: "FilingOutput",
    timestamp: "2025-06-15T11:00:00Z",
  });

  const overrideJustification = {
    override_id: "OVR-6ba7b810-9dad-11d1-80b4-00c04fd430ca",
    actor_role: "CFO",
    justification_text: "Proceeding with incomplete upstream data per regulatory allowance",
    target_entity_id: "EDR-001",
    target_entity_type: "EmissionsDataRecord",
    timestamp: "2025-06-15T11:30:00Z",
  };

  const testData = {
    package_id: "AEP-6ba7b810-9dad-11d1-80b4-00c04fd430c9" as const,
    filing_output_id: "FO-001",
    calculation_run_id: "CR-001",
    emissions_data_record_ids: ["EDR-001", "EDR-002"] as const,
    decision_log_entries: [decisionLog] as const,
    authorization_records: [authRecord] as const,
    override_justifications: [overrideJustification] as const,
    methodology_ids: ["METH-001"] as const,
    assumption_ids: ["ASM-001"] as const,
    created_at: "2025-06-15T12:00:00Z",
    integrity_hash: "abc123packagehash",
  };

  it("instantiates with all fields", () => {
    const pkg = new AuditEvidencePackage(testData);

    expect(pkg.package_id).toBe(testData.package_id);
    expect(pkg.filing_output_id).toBe("FO-001");
    expect(pkg.calculation_run_id).toBe("CR-001");
    expect(pkg.emissions_data_record_ids).toEqual(["EDR-001", "EDR-002"]);
    expect(pkg.decision_log_entries).toHaveLength(1);
    expect(pkg.authorization_records).toHaveLength(1);
    expect(pkg.override_justifications).toHaveLength(1);
    expect(pkg.methodology_ids).toEqual(["METH-001"]);
    expect(pkg.assumption_ids).toEqual(["ASM-001"]);
    expect(pkg.created_at).toBe("2025-06-15T12:00:00Z");
    expect(pkg.integrity_hash).toBe("abc123packagehash");
  });

  it("has readonly fields", () => {
    const pkg = new AuditEvidencePackage(testData);
    expect(pkg.package_id).toBeDefined();
    expect(pkg.filing_output_id).toBeDefined();
    expect(pkg.calculation_run_id).toBeDefined();
    expect(pkg.emissions_data_record_ids).toBeDefined();
    expect(pkg.decision_log_entries).toBeDefined();
    expect(pkg.authorization_records).toBeDefined();
    expect(pkg.override_justifications).toBeDefined();
    expect(pkg.methodology_ids).toBeDefined();
    expect(pkg.assumption_ids).toBeDefined();
    expect(pkg.integrity_hash).toBeDefined();
  });
});
