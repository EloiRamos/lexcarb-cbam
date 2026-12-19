import type { FO_Id, Timestamp, OutputValues } from "../core/types.js";

export class FilingOutput {
  readonly filing_id: FO_Id;
  readonly declaration_id: string;
  readonly reporting_period_start: string;
  readonly reporting_period_end: string;
  readonly calculation_run_id: string;
  readonly computed_values: OutputValues;
  readonly eu_reference_dataset_id: string;
  readonly eu_reference_as_of_date: string;
  readonly created_at: Timestamp;
  readonly integrity_hash: string;
  readonly supersedes_record_id: string | null;
  readonly superseded_at: Timestamp | null;

  constructor(init: Readonly<{
    filing_id: FO_Id;
    declaration_id: string;
    reporting_period_start: string;
    reporting_period_end: string;
    calculation_run_id: string;
    computed_values: OutputValues;
    eu_reference_dataset_id: string;
    eu_reference_as_of_date: string;
    created_at: Timestamp;
    integrity_hash: string;
    supersedes_record_id: string | null;
    superseded_at: Timestamp | null;
  }>) {
    this.filing_id = init.filing_id;
    this.declaration_id = init.declaration_id;
    this.reporting_period_start = init.reporting_period_start;
    this.reporting_period_end = init.reporting_period_end;
    this.calculation_run_id = init.calculation_run_id;
    this.computed_values = { ...init.computed_values };
    this.eu_reference_dataset_id = init.eu_reference_dataset_id;
    this.eu_reference_as_of_date = init.eu_reference_as_of_date;
    this.created_at = init.created_at;
    this.integrity_hash = init.integrity_hash;
    this.supersedes_record_id = init.supersedes_record_id;
    this.superseded_at = init.superseded_at;
  }
}
