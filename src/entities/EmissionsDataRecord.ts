import type { EDR_Id, Timestamp } from "../core/types.js";

export class EmissionsDataRecord {
  readonly record_id: EDR_Id;
  readonly importer_id: string;
  readonly supplier_id: string;
  readonly declared_value: number;
  readonly declared_unit: string;
  readonly declared_source_type: string;
  readonly declared_emission_factor: number;
  readonly declared_emission_factor_unit: string;
  readonly declared_emission_factor_source: string;
  readonly declared_result_unit: string;
  readonly declaration_timestamp: Timestamp;
  readonly supersedes_record_id: string | null;
  readonly superseded_at: Timestamp | null;

  constructor(init: Readonly<{
    record_id: EDR_Id;
    importer_id: string;
    supplier_id: string;
    declared_value: number;
    declared_unit: string;
    declared_source_type: string;
    declared_emission_factor: number;
    declared_emission_factor_unit: string;
    declared_emission_factor_source: string;
    declared_result_unit: string;
    declaration_timestamp: Timestamp;
    supersedes_record_id: string | null;
    superseded_at: Timestamp | null;
  }>) {
    this.record_id = init.record_id;
    this.importer_id = init.importer_id;
    this.supplier_id = init.supplier_id;
    this.declared_value = init.declared_value;
    this.declared_unit = init.declared_unit;
    this.declared_source_type = init.declared_source_type;
    this.declared_emission_factor = init.declared_emission_factor;
    this.declared_emission_factor_unit = init.declared_emission_factor_unit;
    this.declared_emission_factor_source = init.declared_emission_factor_source;
    this.declared_result_unit = init.declared_result_unit;
    this.declaration_timestamp = init.declaration_timestamp;
    this.supersedes_record_id = init.supersedes_record_id;
    this.superseded_at = init.superseded_at;
  }
}
