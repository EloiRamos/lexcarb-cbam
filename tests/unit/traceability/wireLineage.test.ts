import { describe, it, expect } from "vitest";
import {
  wireCalculationLineage,
  wireDeclarationLineage,
  wireFilingLineage,
  wireAuditPackageLineage,
  wireGovernanceLineage,
} from "../../../src/traceability/index.js";

describe("wireCalculationLineage", () => {
  it("returns correct parent references", () => {
    const lineage = wireCalculationLineage(
      ["EDR-aaa", "EDR-bbb"],
      "METH-001",
      ["ASM-001"],
    );
    expect(lineage.emissions_data_record_ids).toEqual(["EDR-aaa", "EDR-bbb"]);
    expect(lineage.methodology_id).toBe("METH-001");
    expect(lineage.assumption_ids).toEqual(["ASM-001"]);
  });

  it("preserves IDs without transformation", () => {
    const edrIds = ["EDR-x"];
    const result = wireCalculationLineage(edrIds, "METH-y", []);
    expect(result.emissions_data_record_ids).toBe(edrIds);
    expect(result.methodology_id).toBe("METH-y");
  });
});

describe("wireDeclarationLineage", () => {
  it("returns correct parent references", () => {
    const lineage = wireDeclarationLineage("CR-abc", "IMP-001", "cement");
    expect(lineage.calculation_run_id).toBe("CR-abc");
    expect(lineage.importer_id).toBe("IMP-001");
    expect(lineage.product_category).toBe("cement");
  });
});

describe("wireFilingLineage", () => {
  it("returns correct parent references", () => {
    const lineage = wireFilingLineage("PD-abc", "CR-abc");
    expect(lineage.declaration_id).toBe("PD-abc");
    expect(lineage.calculation_run_id).toBe("CR-abc");
  });
});

describe("wireAuditPackageLineage", () => {
  it("returns correct parent references", () => {
    const lineage = wireAuditPackageLineage(
      "FO-abc",
      "CR-abc",
      ["EDR-aaa"],
      ["METH-001"],
      ["ASM-001"],
    );
    expect(lineage.filing_output_id).toBe("FO-abc");
    expect(lineage.calculation_run_id).toBe("CR-abc");
    expect(lineage.emissions_data_record_ids).toEqual(["EDR-aaa"]);
    expect(lineage.methodology_ids).toEqual(["METH-001"]);
    expect(lineage.assumption_ids).toEqual(["ASM-001"]);
  });
});

describe("wireGovernanceLineage", () => {
  it("returns correct parent references with values", () => {
    const lineage = wireGovernanceLineage("EDR-aaa", "EmissionsDataRecord");
    expect(lineage.entity_reference_id).toBe("EDR-aaa");
    expect(lineage.entity_reference_type).toBe("EmissionsDataRecord");
  });

  it("handles null references", () => {
    const lineage = wireGovernanceLineage(null, null);
    expect(lineage.entity_reference_id).toBeNull();
    expect(lineage.entity_reference_type).toBeNull();
  });
});
