import { describe, it, expect } from "vitest";
import { CBAMProductDeclaration } from "../../src/entities/CBAMProductDeclaration";

describe("CBAMProductDeclaration", () => {
  const testData = {
    declaration_id: "PD-7c9e6679-7425-40de-944b-e07fc1f90ae7" as const,
    importer_id: "IMP-001",
    product_category: "Iron and Steel",
    calculation_run_id: "CR-001",
    declared_inputs: { activity_data: "1000 kg", emission_factor: "2.5 kgCO2e/kg" },
    computed_outputs: { total_emissions: "2500 kgCO2e" },
    methodology_summary: "Supplier-specific data collection methodology",
    assumptions_summary: ["Proxy factor used for upstream transport"] as const,
    created_at: "2025-06-15T11:00:00Z",
    supersedes_record_id: null,
    superseded_at: null,
  };

  it("instantiates with all fields", () => {
    const decl = new CBAMProductDeclaration(testData);

    expect(decl.declaration_id).toBe(testData.declaration_id);
    expect(decl.importer_id).toBe("IMP-001");
    expect(decl.product_category).toBe("Iron and Steel");
    expect(decl.calculation_run_id).toBe("CR-001");
    expect(decl.methodology_summary).toBe("Supplier-specific data collection methodology");
    expect(decl.assumptions_summary).toEqual(["Proxy factor used for upstream transport"]);
    expect(decl.created_at).toBe("2025-06-15T11:00:00Z");
    expect(decl.supersedes_record_id).toBeNull();
    expect(decl.superseded_at).toBeNull();
  });

  it("has readonly fields", () => {
    const decl = new CBAMProductDeclaration(testData);
    expect(decl.declaration_id).toBeDefined();
    expect(decl.importer_id).toBeDefined();
    expect(decl.product_category).toBeDefined();
    expect(decl.calculation_run_id).toBeDefined();
    expect(decl.declared_inputs).toBeDefined();
    expect(decl.computed_outputs).toBeDefined();
    expect(decl.assumptions_summary).toBeDefined();
  });
});
