import type { EDR_Id, CR_Id, PD_Id, FO_Id, AEP_Id, DLE_Id, AUTH_Id, OVR_Id, Timestamp } from "../core/types.js";
import type { EmissionsDataRecord } from "../entities/EmissionsDataRecord.js";
import type { CalculationRun } from "../entities/CalculationRun.js";
import type { CBAMProductDeclaration } from "../entities/CBAMProductDeclaration.js";
import type { FilingOutput } from "../entities/FilingOutput.js";
import type { AuditEvidencePackage } from "../entities/AuditEvidencePackage.js";
import type { DecisionLogEntry } from "../entities/DecisionLogEntry.js";
import type { AuthorizationRecord } from "../entities/AuthorizationRecord.js";
import type { OverrideJustificationRecord } from "../entities/OverrideJustificationRecord.js";
import type { CalculationInput, CalculationResult } from "../calculation/types.js";
import type { DeclarationInput, FilingOutputInput, AuditPackageInput } from "../artifacts/types.js";
import type { ExportPipelineInput, ExportResult } from "../export/runExportPipeline.js";
import type { DecisionRecordInput, AuthorizationRecordInput, OverrideRecordInput } from "../governance/types.js";

export interface EDRCreateInput {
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
}

export interface CalculationRouteInput {
  readonly calculation_id: CR_Id;
  readonly records: readonly EmissionsDataRecord[];
  readonly created_at: Timestamp;
  readonly methodology_id: string;
  readonly assumption_ids: readonly string[];
  readonly supersedes_record_id?: string | null;
  readonly superseded_at?: Timestamp | null;
}

export interface DeclarationRouteInput {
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

export interface FilingRouteInput {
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

export interface AuditPackageRouteInput {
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

export interface DecisionRouteInput {
  readonly log_id: DLE_Id;
  readonly actor_role: string;
  readonly action_type: string;
  readonly action_description: string;
  readonly justification_text: string | null;
  readonly entity_reference_id: string | null;
  readonly entity_reference_type: string | null;
  readonly timestamp: Timestamp;
}

export interface AuthorizationRouteInput {
  readonly authorization_id: AUTH_Id;
  readonly actor_role: string;
  readonly action_type: string;
  readonly target_entity_id: string;
  readonly target_entity_type: string;
  readonly timestamp: Timestamp;
}

export interface OverrideRouteInput {
  readonly override_id: OVR_Id;
  readonly actor_role: string;
  readonly justification_text: string;
  readonly target_entity_id: string;
  readonly target_entity_type: string;
  readonly timestamp: Timestamp;
}

export interface FullPipelineInput {
  readonly edr_ids: readonly EDR_Id[];
  readonly calculation_id: CR_Id;
  readonly declaration_id: PD_Id;
  readonly filing_id: FO_Id;
  readonly audit_package_id: AEP_Id;

  readonly edr_entries: readonly {
    readonly importer_id: string;
    readonly supplier_id: string;
    readonly declared_value: number;
    readonly declared_unit: string;
    readonly declared_source_type: string;
    readonly declared_emission_factor: number;
    readonly declared_emission_factor_unit: string;
    readonly declared_emission_factor_source: string;
    readonly declared_result_unit: string;
    readonly supersedes_record_id: string | null;
  }[];

  readonly methodology_id: string;
  readonly assumption_ids: readonly string[];

  readonly importer_id: string;
  readonly product_category: string;
  readonly methodology_summary: string;
  readonly assumptions_summary: readonly string[];

  readonly reporting_period_start: string;
  readonly reporting_period_end: string;
  readonly eu_reference_dataset_id: string;
  readonly eu_reference_as_of_date: string;

  readonly supersedes_record_id: string | null;
  readonly superseded_at: Timestamp | null;

  readonly decision_log_entries: readonly DecisionLogEntry[];
  readonly authorization_records: readonly AuthorizationRecord[];
  readonly override_justifications: readonly OverrideJustificationRecord[];

  readonly edr_timestamp: Timestamp;
  readonly calculation_timestamp: Timestamp;
  readonly declaration_timestamp: Timestamp;
  readonly filing_timestamp: Timestamp;
  readonly audit_package_timestamp: Timestamp;
}

export interface FullPipelineResult {
  readonly edrs: readonly EmissionsDataRecord[];
  readonly calculation_result: CalculationResult;
  readonly declaration: CBAMProductDeclaration;
  readonly filing_output: FilingOutput;
  readonly audit_package: AuditEvidencePackage;
  readonly export_result: ExportResult;
}

export type {
  EmissionsDataRecord,
  CalculationRun,
  CBAMProductDeclaration,
  FilingOutput,
  AuditEvidencePackage,
  DecisionLogEntry,
  AuthorizationRecord,
  OverrideJustificationRecord,
  CalculationInput,
  CalculationResult,
  DeclarationInput,
  FilingOutputInput,
  AuditPackageInput,
  ExportPipelineInput,
  ExportResult,
  DecisionRecordInput,
  AuthorizationRecordInput,
  OverrideRecordInput,
};
