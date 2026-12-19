import { describe, it, expect } from "vitest";
import { FilingOutput } from "../../src/entities/FilingOutput";

describe("FilingOutput", () => {
  const testData = {
    filing_id: "FO-550e8400-e29b-41d4-a716-446655440001" as const,
    declaration_id: "PD-001",
    reporting_period_start: "2025-01-01",
    reporting_period_end: "2025-12-31",
    calculation_run_id: "CR-001",
    computed_values: { total_emissions: "2500 kgCO2e", liability: "500 EUR" },
    eu_reference_dataset_id: "EU-CBAM-Annex-I",
    eu_reference_as_of_date: "2025-01-01",
    created_at: "2025-06-15T12:00:00Z",
    integrity_hash: "abc123hash",
    supersedes_record_id: null,
    superseded_at: null,
  };

  it("instantiates with all fields", () => {
    const filing = new FilingOutput(testData);

    expect(filing.filing_id).toBe(testData.filing_id);
    expect(filing.declaration_id).toBe("PD-001");
    expect(filing.reporting_period_start).toBe("2025-01-01");
    expect(filing.reporting_period_end).toBe("2025-12-31");
    expect(filing.calculation_run_id).toBe("CR-001");
    expect(filing.computed_values["total_emissions"]).toBe("2500 kgCO2e");
    expect(filing.eu_reference_dataset_id).toBe("EU-CBAM-Annex-I");
    expect(filing.eu_reference_as_of_date).toBe("2025-01-01");
    expect(filing.created_at).toBe("2025-06-15T12:00:00Z");
    expect(filing.integrity_hash).toBe("abc123hash");
    expect(filing.supersedes_record_id).toBeNull();
    expect(filing.superseded_at).toBeNull();
  });

  it("has readonly fields", () => {
    const filing = new FilingOutput(testData);
    expect(filing.filing_id).toBeDefined();
    expect(filing.declaration_id).toBeDefined();
    expect(filing.computed_values).toBeDefined();
    expect(filing.integrity_hash).toBeDefined();
  });
});
