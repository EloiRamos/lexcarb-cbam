export interface ApiResponse {
  readonly status: number;
  readonly body: unknown;
  readonly error?: string;
}

export interface BatchEdrRequest {
  readonly records: readonly Record<string, unknown>[];
}

export interface BatchEdrResponse {
  readonly count: number;
  readonly created: readonly string[];
}

export type RouteHandler = (req: import("node:http").IncomingMessage, res: import("node:http").ServerResponse) => Promise<void>;

export type DemoRuntimeStatus =
  | "EMPTY"
  | "DEMO_LOADED"
  | "POPULATED_NON_DEMO"
  | "PARTIAL_DEMO_STATE";

export interface DemoWorkspaceDatasetStreamPresence {
  readonly expected_count: number;
  readonly actual_count: number;
  readonly expected_ids: readonly string[];
  readonly present_ids: readonly string[];
  readonly is_complete: boolean;
}

export interface DemoWorkspaceDatasetPresenceMap {
  readonly emissions_data_records: DemoWorkspaceDatasetStreamPresence;
  readonly calculation_runs: DemoWorkspaceDatasetStreamPresence;
  readonly declarations: DemoWorkspaceDatasetStreamPresence;
  readonly filing_outputs: DemoWorkspaceDatasetStreamPresence;
  readonly audit_evidence_packages: DemoWorkspaceDatasetStreamPresence;
  readonly decision_log_entries: DemoWorkspaceDatasetStreamPresence;
}

export interface DemoWorkspaceStreamCounts {
  readonly emissions_data_records: number;
  readonly calculation_runs: number;
  readonly declarations: number;
  readonly filing_outputs: number;
  readonly audit_evidence_packages: number;
  readonly decision_log_entries: number;
}

export interface DemoWorkspaceStateResponse {
  readonly current_context_id: string;
  readonly stream_counts: DemoWorkspaceStreamCounts;
  readonly demo_dataset_presence: DemoWorkspaceDatasetPresenceMap;
  readonly runtime_status: DemoRuntimeStatus;
}
