import { describe, it, expect } from "vitest";
import {
  generateEDR_Id,
  generateCR_Id,
  generatePD_Id,
  generateFO_Id,
  generateAEP_Id,
  generateDLE_Id,
  generateAUTH_Id,
  generateOVR_Id,
  generateMETH_Id,
  generateASM_Id,
} from "../../../src/traceability/index.js";
import type {
  EDR_IdInput,
  CR_IdInput,
  PD_IdInput,
  FO_IdInput,
  AEP_IdInput,
  DLE_IdInput,
  AUTH_IdInput,
  OVR_IdInput,
  METH_IdInput,
  ASM_IdInput,
} from "../../../src/traceability/types.js";

describe("ID generation — determinism", () => {
  it("generateEDR_Id produces same ID for same inputs", () => {
    const input: EDR_IdInput = {
      importer_id: "IMP-001",
      supplier_id: "SUP-001",
      declared_value: 1000,
      declared_unit: "kg",
      declared_emission_factor: 1.85,
      declaration_timestamp: "2025-06-15T09:00:00Z",
    };
    expect(generateEDR_Id(input)).toBe(generateEDR_Id(input));
  });

  it("generateCR_Id produces same ID for same inputs", () => {
    const input: CR_IdInput = {
      emissions_data_record_ids: ["EDR-aaa", "EDR-bbb"],
      methodology_id: "METH-001",
      assumption_ids: ["ASM-001"],
      input_values: { activity_data: "1000.0000 kg" },
    };
    expect(generateCR_Id(input)).toBe(generateCR_Id(input));
  });

  it("generatePD_Id produces same ID for same inputs", () => {
    const input: PD_IdInput = {
      calculation_run_id: "CR-abc",
      importer_id: "IMP-001",
      product_category: "cement",
      created_at: "2025-06-15T10:00:00Z",
    };
    expect(generatePD_Id(input)).toBe(generatePD_Id(input));
  });

  it("generateFO_Id produces same ID for same inputs", () => {
    const input: FO_IdInput = {
      declaration_id: "PD-abc",
      reporting_period_start: "2025-01-01",
      reporting_period_end: "2025-12-31",
      created_at: "2025-06-15T11:00:00Z",
    };
    expect(generateFO_Id(input)).toBe(generateFO_Id(input));
  });

  it("generateAEP_Id produces same ID for same inputs", () => {
    const input: AEP_IdInput = {
      filing_output_id: "FO-abc",
      calculation_run_id: "CR-abc",
      emissions_data_record_ids: ["EDR-aaa"],
      created_at: "2025-06-15T12:00:00Z",
    };
    expect(generateAEP_Id(input)).toBe(generateAEP_Id(input));
  });

  it("generateDLE_Id produces same ID for same inputs", () => {
    const input: DLE_IdInput = {
      actor_role: "Importer",
      action_type: "data_entry",
      entity_reference_id: "EDR-aaa",
      timestamp: "2025-06-15T09:00:00Z",
    };
    expect(generateDLE_Id(input)).toBe(generateDLE_Id(input));
  });

  it("generateAUTH_Id produces same ID for same inputs", () => {
    const input: AUTH_IdInput = {
      actor_role: "CFO",
      action_type: "sign_off",
      target_entity_id: "FO-abc",
      timestamp: "2025-06-15T11:00:00Z",
    };
    expect(generateAUTH_Id(input)).toBe(generateAUTH_Id(input));
  });

  it("generateOVR_Id produces same ID for same inputs", () => {
    const input: OVR_IdInput = {
      actor_role: "CFO",
      target_entity_id: "FO-abc",
      timestamp: "2025-06-15T11:00:00Z",
    };
    expect(generateOVR_Id(input)).toBe(generateOVR_Id(input));
  });

  it("generateMETH_Id produces same ID for same inputs", () => {
    const input: METH_IdInput = {
      importer_id: "IMP-001",
      created_at: "2025-06-15T08:00:00Z",
    };
    expect(generateMETH_Id(input)).toBe(generateMETH_Id(input));
  });

  it("generateASM_Id produces same ID for same inputs", () => {
    const input: ASM_IdInput = {
      importer_id: "IMP-001",
      created_at: "2025-06-15T08:30:00Z",
    };
    expect(generateASM_Id(input)).toBe(generateASM_Id(input));
  });
});

describe("ID generation — prefix format", () => {
  it("generateEDR_Id starts with EDR-", () => {
    const id = generateEDR_Id({
      importer_id: "IMP-001",
      supplier_id: "SUP-001",
      declared_value: 1000,
      declared_unit: "kg",
      declared_emission_factor: 1.85,
      declaration_timestamp: "2025-06-15T09:00:00Z",
    });
    expect(id).toMatch(/^EDR-[0-9a-f]{32}$/);
  });

  it("generateCR_Id starts with CR-", () => {
    const id = generateCR_Id({
      emissions_data_record_ids: ["EDR-aaa"],
      methodology_id: "METH-001",
      assumption_ids: [],
      input_values: {},
    });
    expect(id).toMatch(/^CR-[0-9a-f]{32}$/);
  });

  it("generatePD_Id starts with PD-", () => {
    const id = generatePD_Id({
      calculation_run_id: "CR-abc",
      importer_id: "IMP-001",
      product_category: "cement",
      created_at: "2025-01-01T00:00:00Z",
    });
    expect(id).toMatch(/^PD-[0-9a-f]{32}$/);
  });

  it("generateFO_Id starts with FO-", () => {
    const id = generateFO_Id({
      declaration_id: "PD-abc",
      reporting_period_start: "2025-01-01",
      reporting_period_end: "2025-12-31",
      created_at: "2025-01-01T00:00:00Z",
    });
    expect(id).toMatch(/^FO-[0-9a-f]{32}$/);
  });

  it("generateAEP_Id starts with AEP-", () => {
    const id = generateAEP_Id({
      filing_output_id: "FO-abc",
      calculation_run_id: "CR-abc",
      emissions_data_record_ids: [],
      created_at: "2025-01-01T00:00:00Z",
    });
    expect(id).toMatch(/^AEP-[0-9a-f]{32}$/);
  });

  it("generateDLE_Id starts with DLE-", () => {
    const id = generateDLE_Id({
      actor_role: "Importer",
      action_type: "data_entry",
      entity_reference_id: null,
      timestamp: "2025-01-01T00:00:00Z",
    });
    expect(id).toMatch(/^DLE-[0-9a-f]{32}$/);
  });

  it("generateAUTH_Id starts with AUTH-", () => {
    const id = generateAUTH_Id({
      actor_role: "CFO",
      action_type: "sign_off",
      target_entity_id: "FO-abc",
      timestamp: "2025-01-01T00:00:00Z",
    });
    expect(id).toMatch(/^AUTH-[0-9a-f]{32}$/);
  });

  it("generateOVR_Id starts with OVR-", () => {
    const id = generateOVR_Id({
      actor_role: "CFO",
      target_entity_id: "FO-abc",
      timestamp: "2025-01-01T00:00:00Z",
    });
    expect(id).toMatch(/^OVR-[0-9a-f]{32}$/);
  });

  it("generateMETH_Id starts with METH-", () => {
    const id = generateMETH_Id({
      importer_id: "IMP-001",
      created_at: "2025-01-01T00:00:00Z",
    });
    expect(id).toMatch(/^METH-[0-9a-f]{32}$/);
  });

  it("generateASM_Id starts with ASM-", () => {
    const id = generateASM_Id({
      importer_id: "IMP-001",
      created_at: "2025-01-01T00:00:00Z",
    });
    expect(id).toMatch(/^ASM-[0-9a-f]{32}$/);
  });
});

describe("ID generation — different inputs produce different IDs", () => {
  it("generateEDR_Id differs for different declared_value", () => {
    const base = {
      importer_id: "IMP-001",
      supplier_id: "SUP-001",
      declared_unit: "kg",
      declared_emission_factor: 1.85,
      declaration_timestamp: "2025-06-15T09:00:00Z",
    };
    const id1 = generateEDR_Id({ ...base, declared_value: 1000 });
    const id2 = generateEDR_Id({ ...base, declared_value: 2000 });
    expect(id1).not.toBe(id2);
  });

  it("generateDLE_Id differs for different entity_reference_id", () => {
    const base = {
      actor_role: "Importer",
      action_type: "data_entry",
      timestamp: "2025-06-15T09:00:00Z",
    };
    const id1 = generateDLE_Id({ ...base, entity_reference_id: "EDR-aaa" });
    const id2 = generateDLE_Id({ ...base, entity_reference_id: "EDR-bbb" });
    expect(id1).not.toBe(id2);
  });
});

describe("ID generation — no randomness", () => {
  it("generateEDR_Id produces identical results over 100 calls", () => {
    const input: EDR_IdInput = {
      importer_id: "IMP-001",
      supplier_id: "SUP-001",
      declared_value: 1000,
      declared_unit: "kg",
      declared_emission_factor: 1.85,
      declaration_timestamp: "2025-06-15T09:00:00Z",
    };
    const first = generateEDR_Id(input);
    for (let i = 0; i < 99; i++) {
      expect(generateEDR_Id(input)).toBe(first);
    }
  });
});

describe("ID generation — CR_Id input order independence", () => {
  it("generateCR_Id produces same ID regardless of array input order", () => {
    const base = {
      methodology_id: "METH-001",
      assumption_ids: ["ASM-002", "ASM-001"],
      input_values: { activity_data: "1000.0000 kg" },
    };
    const id1 = generateCR_Id({
      ...base,
      emissions_data_record_ids: ["EDR-aaa", "EDR-bbb"],
    });
    const id2 = generateCR_Id({
      ...base,
      emissions_data_record_ids: ["EDR-bbb", "EDR-aaa"],
    });
    expect(id1).toBe(id2);
  });
});

describe("ID generation — DLE_Id with null entity_reference_id", () => {
  it("generateDLE_Id handles null entity_reference_id", () => {
    const id = generateDLE_Id({
      actor_role: "Importer",
      action_type: "data_entry",
      entity_reference_id: null,
      timestamp: "2025-06-15T09:00:00Z",
    });
    expect(id).toMatch(/^DLE-[0-9a-f]{32}$/);
  });
});
