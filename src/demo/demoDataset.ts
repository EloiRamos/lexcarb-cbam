export interface DemoEdrEntry {
  readonly record_id: string;
  readonly importer_id: string;
  readonly supplier_id: string;
  readonly declared_value: number;
  readonly declared_unit: string;
  readonly declared_source_type: string;
  readonly declared_emission_factor: number;
  readonly declared_emission_factor_unit: string;
  readonly declared_emission_factor_source: string;
  readonly declared_result_unit: string;
  readonly declaration_timestamp: string;
  readonly supersedes_record_id: string | null;
  readonly superseded_at: string | null;
}

export const DEMO_EDR_RECORDS: readonly DemoEdrEntry[] = [
  {
    record_id: "EDR-00000000000000000000000000000001",
    importer_id: "IMP-EU-STEEL-01",
    supplier_id: "SUP-TR-STEEL-01",
    declared_value: 5000,
    declared_unit: "tonnes",
    declared_source_type: "actual",
    declared_emission_factor: 1.92,
    declared_emission_factor_unit: "tCO2e/tonne",
    declared_emission_factor_source: "Synthetic factor set - Steel",
    declared_result_unit: "tCO2e",
    declaration_timestamp: "2026-01-15T09:00:00Z",
    supersedes_record_id: null,
    superseded_at: null,
  },
  {
    record_id: "EDR-00000000000000000000000000000002",
    importer_id: "IMP-EU-ALU-02",
    supplier_id: "SUP-CN-ALU-01",
    declared_value: 2000,
    declared_unit: "tonnes",
    declared_source_type: "indirect",
    declared_emission_factor: 11.5,
    declared_emission_factor_unit: "tCO2e/tonne",
    declared_emission_factor_source: "Synthetic factor set - Aluminium",
    declared_result_unit: "tCO2e",
    declaration_timestamp: "2026-01-20T10:30:00Z",
    supersedes_record_id: null,
    superseded_at: null,
  },
  {
    record_id: "EDR-00000000000000000000000000000003",
    importer_id: "IMP-EU-CEMENT-03",
    supplier_id: "SUP-IN-CEMENT-01",
    declared_value: 10000,
    declared_unit: "tonnes",
    declared_source_type: "actual",
    declared_emission_factor: 0.64,
    declared_emission_factor_unit: "tCO2e/tonne",
    declared_emission_factor_source: "Synthetic factor set - Cement",
    declared_result_unit: "tCO2e",
    declaration_timestamp: "2026-02-01T08:00:00Z",
    supersedes_record_id: null,
    superseded_at: null,
  },
  {
    record_id: "EDR-00000000000000000000000000000004",
    importer_id: "IMP-EU-FERT-04",
    supplier_id: "SUP-MA-FERT-01",
    declared_value: 3000,
    declared_unit: "tonnes",
    declared_source_type: "direct",
    declared_emission_factor: 3.8,
    declared_emission_factor_unit: "tCO2e/tonne",
    declared_emission_factor_source: "Synthetic factor set - Fertilizers",
    declared_result_unit: "tCO2e",
    declaration_timestamp: "2026-02-15T14:00:00Z",
    supersedes_record_id: null,
    superseded_at: null,
  },
  {
    record_id: "EDR-00000000000000000000000000000005",
    importer_id: "IMP-EU-ELEC-05",
    supplier_id: "SUP-BA-ELEC-01",
    declared_value: 50000,
    declared_unit: "MWh",
    declared_source_type: "indirect",
    declared_emission_factor: 0.65,
    declared_emission_factor_unit: "tCO2e/MWh",
    declared_emission_factor_source: "Synthetic factor set - Electricity",
    declared_result_unit: "tCO2e",
    declaration_timestamp: "2026-03-01T12:00:00Z",
    supersedes_record_id: null,
    superseded_at: null,
  },
];

export const DEMO_PIPELINE_CONFIG = {
  calculation_id: "CR-00000000000000000000000000000001",
  declaration_id: "PD-00000000000000000000000000000001",
  filing_id: "FO-00000000000000000000000000000001",
  audit_package_id: "AEP-00000000000000000000000000000001",
  methodology_id: "METH-SYNTHETIC-MULTIPLICATION",
  assumption_ids: ["ASM-SYNTHETIC-EF", "ASM-SYNTHETIC-ACTIVITY"],
  importer_id: "IMP-EU-STEEL-01",
  product_category: "CBAM goods - Q1 2026",
  methodology_summary:
    "Declared synthetic activity multiplied by declared synthetic emission factors",
  assumptions_summary: [
    "Emission factors are synthetic values",
    "Activity quantities are synthetic values",
  ],
  reporting_period_start: "2026-01-01",
  reporting_period_end: "2026-03-31",
  eu_reference_dataset_id: "SYNTHETIC-REFERENCE-2026-Q1",
  eu_reference_as_of_date: "2026-03-31",
  supersedes_record_id: null,
  superseded_at: null,
  calculation_timestamp: "2026-04-01T10:00:00Z",
  declaration_timestamp: "2026-04-01T11:00:00Z",
  filing_timestamp: "2026-04-01T12:00:00Z",
  audit_package_timestamp: "2026-04-01T13:00:00Z",
} as const;
