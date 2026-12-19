import type { PD_Id, FO_Id, AEP_Id, Timestamp } from "../core/types.js";
import type { CalculationRun } from "../entities/CalculationRun.js";
import type { CBAMProductDeclaration } from "../entities/CBAMProductDeclaration.js";
import type { FilingOutput } from "../entities/FilingOutput.js";
import type { DecisionLogEntry } from "../entities/DecisionLogEntry.js";
import type { AuthorizationRecord } from "../entities/AuthorizationRecord.js";
import type { OverrideJustificationRecord } from "../entities/OverrideJustificationRecord.js";

export interface DeclarationInput {
  readonly calculation_run: CalculationRun;
  readonly declaration_id: PD_Id;
  readonly created_at: Timestamp;
  readonly importer_id: string;
  readonly product_category: string;
  readonly methodology_summary: string;
  readonly assumptions_summary: readonly string[];
  readonly supersedes_record_id?: string | null;
  readonly superseded_at?: Timestamp | null;
}

export interface FilingOutputInput {
  readonly declaration: CBAMProductDeclaration;
  readonly filing_id: FO_Id;
  readonly created_at: Timestamp;
  readonly reporting_period_start: string;
  readonly reporting_period_end: string;
  readonly eu_reference_dataset_id: string;
  readonly eu_reference_as_of_date: string;
  readonly supersedes_record_id: string | null;
  readonly superseded_at: Timestamp | null;
}

export interface AuditPackageInput {
  readonly filing_output: FilingOutput;
  readonly calculation_run: CalculationRun;
  readonly package_id: AEP_Id;
  readonly created_at: Timestamp;
  readonly decision_log_entries: readonly DecisionLogEntry[];
  readonly authorization_records: readonly AuthorizationRecord[];
  readonly override_justifications: readonly OverrideJustificationRecord[];
  readonly supersedes_record_id?: string | null;
  readonly superseded_at?: Timestamp | null;
}
