import type { AEP_Id, Timestamp } from "../core/types.js";
import type { DecisionLogEntry } from "./DecisionLogEntry.js";
import type { AuthorizationRecord } from "./AuthorizationRecord.js";
import type { OverrideJustificationRecord } from "./OverrideJustificationRecord.js";

export class AuditEvidencePackage {
  readonly package_id: AEP_Id;
  readonly filing_output_id: string;
  readonly calculation_run_id: string;
  readonly emissions_data_record_ids: readonly string[];
  readonly decision_log_entries: readonly DecisionLogEntry[];
  readonly authorization_records: readonly AuthorizationRecord[];
  readonly override_justifications: readonly OverrideJustificationRecord[];
  readonly methodology_ids: readonly string[];
  readonly assumption_ids: readonly string[];
  readonly created_at: Timestamp;
  readonly integrity_hash: string;
  declare readonly supersedes_record_id?: string | null;
  declare readonly superseded_at?: Timestamp | null;

  constructor(init: Readonly<{
    package_id: AEP_Id;
    filing_output_id: string;
    calculation_run_id: string;
    emissions_data_record_ids: readonly string[];
    decision_log_entries: readonly DecisionLogEntry[];
    authorization_records: readonly AuthorizationRecord[];
    override_justifications: readonly OverrideJustificationRecord[];
    methodology_ids: readonly string[];
    assumption_ids: readonly string[];
    created_at: Timestamp;
    integrity_hash: string;
    supersedes_record_id?: string | null;
    superseded_at?: Timestamp | null;
  }>) {
    this.package_id = init.package_id;
    this.filing_output_id = init.filing_output_id;
    this.calculation_run_id = init.calculation_run_id;
    this.emissions_data_record_ids = [...init.emissions_data_record_ids];
    this.decision_log_entries = [...init.decision_log_entries];
    this.authorization_records = [...init.authorization_records];
    this.override_justifications = [...init.override_justifications];
    this.methodology_ids = [...init.methodology_ids];
    this.assumption_ids = [...init.assumption_ids];
    this.created_at = init.created_at;
    this.integrity_hash = init.integrity_hash;
    if (init.supersedes_record_id !== undefined) this.supersedes_record_id = init.supersedes_record_id;
    if (init.superseded_at !== undefined) this.superseded_at = init.superseded_at;
  }
}
