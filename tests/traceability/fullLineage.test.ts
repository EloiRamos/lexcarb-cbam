import { describe, it, expect } from "vitest";
import {
  generateEDR_Id,
  generateCR_Id,
  generatePD_Id,
  generateFO_Id,
  generateAEP_Id,
  generateDLE_Id,
  generateAUTH_Id,
  wireCalculationLineage,
  wireDeclarationLineage,
  wireFilingLineage,
  wireAuditPackageLineage,
  wireGovernanceLineage,
} from "../../src/traceability/index.js";

function buildFullLineage() {
  const edrId = generateEDR_Id({
    importer_id: "IMP-001",
    supplier_id: "SUP-001",
    declared_value: 1000,
    declared_unit: "kg",
    declared_emission_factor: 1.85,
    declaration_timestamp: "2025-06-15T09:00:00Z",
  });

  const methId = "METH-placeholder";
  const asmIds: string[] = [];

  const calcLineage = wireCalculationLineage([edrId], methId, asmIds);
  expect(calcLineage.emissions_data_record_ids).toEqual([edrId]);

  const crId = generateCR_Id({
    emissions_data_record_ids: [edrId],
    methodology_id: methId,
    assumption_ids: asmIds,
    input_values: { activity_data: "1000.0000 kg", emission_factor: "1.8500 kgCO2e/kg" },
  });

  const declLineage = wireDeclarationLineage(crId, "IMP-001", "cement");
  expect(declLineage.calculation_run_id).toBe(crId);

  const pdId = generatePD_Id({
    calculation_run_id: crId,
    importer_id: "IMP-001",
    product_category: "cement",
    created_at: "2025-06-15T10:00:00Z",
  });

  const filingLineage = wireFilingLineage(pdId, crId);
  expect(filingLineage.declaration_id).toBe(pdId);

  const foId = generateFO_Id({
    declaration_id: pdId,
    reporting_period_start: "2025-01-01",
    reporting_period_end: "2025-12-31",
    created_at: "2025-06-15T11:00:00Z",
  });

  const dleId = generateDLE_Id({
    actor_role: "CFO",
    action_type: "sign_off",
    entity_reference_id: foId,
    timestamp: "2025-06-15T11:30:00Z",
  });

  const authId = generateAUTH_Id({
    actor_role: "CFO",
    action_type: "sign_off",
    target_entity_id: foId,
    timestamp: "2025-06-15T11:30:00Z",
  });

  const govLineage = wireGovernanceLineage(foId, "FilingOutput");
  expect(govLineage.entity_reference_id).toBe(foId);

  const aepLineage = wireAuditPackageLineage(
    foId,
    crId,
    [edrId],
    [methId],
    asmIds,
  );
  expect(aepLineage.filing_output_id).toBe(foId);
  expect(aepLineage.calculation_run_id).toBe(crId);
  expect(aepLineage.emissions_data_record_ids).toEqual([edrId]);

  const aepId = generateAEP_Id({
    filing_output_id: foId,
    calculation_run_id: crId,
    emissions_data_record_ids: [edrId],
    created_at: "2025-06-15T12:00:00Z",
  });

  return {
    edrId, crId, pdId, foId, aepId, dleId, authId,
    calcLineage, declLineage, filingLineage, aepLineage, govLineage,
  };
}

describe("Full lineage chain", () => {
  it("constructs a complete EDR → CR → PD → FO → AEP chain", () => {
    const chain = buildFullLineage();

    expect(chain.edrId).toMatch(/^EDR-[0-9a-f]{32}$/);
    expect(chain.crId).toMatch(/^CR-[0-9a-f]{32}$/);
    expect(chain.pdId).toMatch(/^PD-[0-9a-f]{32}$/);
    expect(chain.foId).toMatch(/^FO-[0-9a-f]{32}$/);
    expect(chain.aepId).toMatch(/^AEP-[0-9a-f]{32}$/);
    expect(chain.dleId).toMatch(/^DLE-[0-9a-f]{32}$/);
    expect(chain.authId).toMatch(/^AUTH-[0-9a-f]{32}$/);
  });

  it("produces identical chain on repeated execution", () => {
    const chain1 = buildFullLineage();
    const chain2 = buildFullLineage();

    expect(chain1.edrId).toBe(chain2.edrId);
    expect(chain1.crId).toBe(chain2.crId);
    expect(chain1.pdId).toBe(chain2.pdId);
    expect(chain1.foId).toBe(chain2.foId);
    expect(chain1.aepId).toBe(chain2.aepId);
    expect(chain1.dleId).toBe(chain2.dleId);
    expect(chain1.authId).toBe(chain2.authId);
  });

  it("wires lineage references correctly across the full chain", () => {
    const chain = buildFullLineage();

    expect(chain.aepLineage.filing_output_id).toBe(chain.foId);
    expect(chain.aepLineage.calculation_run_id).toBe(chain.crId);
    expect(chain.aepLineage.emissions_data_record_ids).toContain(chain.edrId);

    expect(chain.filingLineage.declaration_id).toBe(chain.pdId);
    expect(chain.filingLineage.calculation_run_id).toBe(chain.crId);

    expect(chain.declLineage.calculation_run_id).toBe(chain.crId);

    expect(chain.calcLineage.emissions_data_record_ids).toContain(chain.edrId);
  });
});
