import type { PD_Id, Timestamp, InputValues, OutputValues } from "../core/types.js";

export class CBAMProductDeclaration {
  readonly declaration_id: PD_Id;
  readonly importer_id: string;
  readonly product_category: string;
  readonly calculation_run_id: string;
  readonly declared_inputs: InputValues;
  readonly computed_outputs: OutputValues;
  readonly methodology_summary: string;
  readonly assumptions_summary: readonly string[];
  readonly created_at: Timestamp;
  readonly supersedes_record_id: string | null;
  readonly superseded_at: Timestamp | null;

  constructor(init: Readonly<{
    declaration_id: PD_Id;
    importer_id: string;
    product_category: string;
    calculation_run_id: string;
    declared_inputs: InputValues;
    computed_outputs: OutputValues;
    methodology_summary: string;
    assumptions_summary: readonly string[];
    created_at: Timestamp;
    supersedes_record_id: string | null;
    superseded_at: Timestamp | null;
  }>) {
    this.declaration_id = init.declaration_id;
    this.importer_id = init.importer_id;
    this.product_category = init.product_category;
    this.calculation_run_id = init.calculation_run_id;
    this.declared_inputs = { ...init.declared_inputs };
    this.computed_outputs = { ...init.computed_outputs };
    this.methodology_summary = init.methodology_summary;
    this.assumptions_summary = [...init.assumptions_summary];
    this.created_at = init.created_at;
    this.supersedes_record_id = init.supersedes_record_id;
    this.superseded_at = init.superseded_at;
  }
}
