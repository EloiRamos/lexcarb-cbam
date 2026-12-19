export type EdrExampleDataset = {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly data: {
    readonly record_id: string;
    readonly importer_id: string;
    readonly supplier_id: string;
    readonly declared_value: string;
    readonly declared_unit: string;
    readonly declared_source_type: string;
    readonly declared_emission_factor: string;
    readonly declared_emission_factor_unit: string;
    readonly declared_emission_factor_source: string;
    readonly declared_result_unit: string;
    readonly declaration_timestamp: string;
    readonly supersedes_record_id: string;
  };
};

export const EXAMPLE_DATASETS: readonly EdrExampleDataset[] = [
  {
    id: "EXAMPLE-001",
    name: "Steel Import",
    description: "Synthetic example for a steel import EDR",
    data: {
      record_id: "EDR-a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6",
      importer_id: "IMP-STEEL-001",
      supplier_id: "SUP-STEEL-001",
      declared_value: "5000",
      declared_unit: "tonnes",
      declared_source_type: "direct",
      declared_emission_factor: "1.8",
      declared_emission_factor_unit: "tCO2/tonne",
      declared_emission_factor_source: "Synthetic factor set",
      declared_result_unit: "tCO2",
      declaration_timestamp: "2026-01-15T00:00:00Z",
      supersedes_record_id: "",
    },
  },
  {
    id: "EXAMPLE-002",
    name: "Cement Import",
    description: "Synthetic example for a cement import EDR",
    data: {
      record_id: "EDR-b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7",
      importer_id: "IMP-CEMENT-001",
      supplier_id: "SUP-CEMENT-001",
      declared_value: "3000",
      declared_unit: "tonnes",
      declared_source_type: "indirect",
      declared_emission_factor: "0.9",
      declared_emission_factor_unit: "tCO2/tonne",
      declared_emission_factor_source: "Synthetic factor set",
      declared_result_unit: "tCO2",
      declaration_timestamp: "2026-02-10T00:00:00Z",
      supersedes_record_id: "",
    },
  },
  {
    id: "EXAMPLE-003",
    name: "Aluminium Import",
    description: "Example dataset for an aluminium import EDR",
    data: {
      record_id: "EDR-c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8",
      importer_id: "IMP-ALUM-001",
      supplier_id: "SUP-ALUM-001",
      declared_value: "2000",
      declared_unit: "tonnes",
      declared_source_type: "direct",
      declared_emission_factor: "11.5",
      declared_emission_factor_unit: "tCO2/tonne",
      declared_emission_factor_source: "Synthetic factor set",
      declared_result_unit: "tCO2",
      declaration_timestamp: "2026-03-20T00:00:00Z",
      supersedes_record_id: "",
    },
  },
] as const;
