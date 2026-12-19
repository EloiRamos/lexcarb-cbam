export interface EDR_IdInput {
  readonly importer_id: string;
  readonly supplier_id: string;
  readonly declared_value: number;
  readonly declared_unit: string;
  readonly declared_emission_factor: number;
  readonly declaration_timestamp: string;
}

export interface CR_IdInput {
  readonly emissions_data_record_ids: readonly string[];
  readonly methodology_id: string;
  readonly assumption_ids: readonly string[];
  readonly input_values: Readonly<Record<string, string>>;
}

export interface PD_IdInput {
  readonly calculation_run_id: string;
  readonly importer_id: string;
  readonly product_category: string;
  readonly created_at: string;
}

export interface FO_IdInput {
  readonly declaration_id: string;
  readonly reporting_period_start: string;
  readonly reporting_period_end: string;
  readonly created_at: string;
}

export interface AEP_IdInput {
  readonly filing_output_id: string;
  readonly calculation_run_id: string;
  readonly emissions_data_record_ids: readonly string[];
  readonly created_at: string;
}

export interface DLE_IdInput {
  readonly actor_role: string;
  readonly action_type: string;
  readonly entity_reference_id: string | null;
  readonly timestamp: string;
}

export interface AUTH_IdInput {
  readonly actor_role: string;
  readonly action_type: string;
  readonly target_entity_id: string;
  readonly timestamp: string;
}

export interface OVR_IdInput {
  readonly actor_role: string;
  readonly target_entity_id: string;
  readonly timestamp: string;
}

export interface METH_IdInput {
  readonly importer_id: string;
  readonly created_at: string;
}

export interface ASM_IdInput {
  readonly importer_id: string;
  readonly created_at: string;
}

export interface CalculationLineage {
  readonly emissions_data_record_ids: readonly string[];
  readonly methodology_id: string;
  readonly assumption_ids: readonly string[];
}

export interface DeclarationLineage {
  readonly calculation_run_id: string;
  readonly importer_id: string;
  readonly product_category: string;
}

export interface FilingLineage {
  readonly declaration_id: string;
  readonly calculation_run_id: string;
}

export interface AuditPackageLineage {
  readonly filing_output_id: string;
  readonly calculation_run_id: string;
  readonly emissions_data_record_ids: readonly string[];
  readonly methodology_ids: readonly string[];
  readonly assumption_ids: readonly string[];
}

export interface GovernanceLineage {
  readonly entity_reference_id: string | null;
  readonly entity_reference_type: string | null;
}
