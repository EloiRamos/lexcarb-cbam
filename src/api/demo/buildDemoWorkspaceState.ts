import type {
  DemoRuntimeStatus,
  DemoWorkspaceDatasetPresenceMap,
  DemoWorkspaceDatasetStreamPresence,
  DemoWorkspaceStateResponse,
} from "../types.js";
import { buildDemoAtomicPayload } from "./buildDemoAtomicPayload.js";

const CONTEXT_PREFIX = "DEMO_RUN_";

let currentContextSequence = 1;

function padContextSequence(sequence: number): string {
  return String(sequence).padStart(4, "0");
}

export function formatDemoContextId(sequence: number): string {
  return `${CONTEXT_PREFIX}${padContextSequence(sequence)}`;
}

export function getCurrentDemoContextId(): string {
  return formatDemoContextId(currentContextSequence);
}

export function advanceDemoContextId(): string {
  currentContextSequence += 1;
  return formatDemoContextId(currentContextSequence);
}

export function resetDemoRuntimeContextForTests(): void {
  currentContextSequence = 1;
}

const CONTEXT_SEQUENCE_PATTERN = /^DEMO_RUN_(\d+)$/;

export function extractContextSequence(contextId: string): number | null {
  const match = CONTEXT_SEQUENCE_PATTERN.exec(contextId);
  if (!match) return null;
  const parsed = Number.parseInt(match[1]!, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function initializeDemoRuntimeContextSequence(sequence: number): void {
  if (!Number.isFinite(sequence) || sequence < 1) {
    currentContextSequence = 1;
    return;
  }
  currentContextSequence = sequence;
}

function parseRecordContextId(record: Record<string, unknown>): string | null {
  const value = record["demo_context_id"];
  return typeof value === "string" ? value : null;
}

function filterRecordsForContext(records: readonly Record<string, unknown>[], contextId: string): readonly Record<string, unknown>[] {
  return records.filter((record) => parseRecordContextId(record) === contextId);
}

function collectIds(records: readonly Record<string, unknown>[], idField: string): readonly string[] {
  return records
    .map((record) => record[idField])
    .filter((value): value is string => typeof value === "string");
}

function buildStreamPresence(expectedIds: readonly string[], actualIds: readonly string[]): DemoWorkspaceDatasetStreamPresence {
  const actualSet = new Set(actualIds);
  const expectedPresent = expectedIds.filter((id) => actualSet.has(id));

  return {
    expected_count: expectedIds.length,
    actual_count: actualIds.length,
    expected_ids: expectedIds,
    present_ids: actualIds,
    is_complete: expectedPresent.length === expectedIds.length,
  };
}

interface BuildDemoWorkspaceStateInput {
  readonly currentContextId: string;
  readonly emissions_data_records: readonly Record<string, unknown>[];
  readonly calculation_runs: readonly Record<string, unknown>[];
  readonly declarations: readonly Record<string, unknown>[];
  readonly filing_outputs: readonly Record<string, unknown>[];
  readonly audit_evidence_packages: readonly Record<string, unknown>[];
  readonly decision_log_entries: readonly Record<string, unknown>[];
}

function classifyRuntimeStatus(
  presence: DemoWorkspaceDatasetPresenceMap,
): DemoRuntimeStatus {
  const streams = [
    presence.emissions_data_records,
    presence.calculation_runs,
    presence.declarations,
    presence.filing_outputs,
    presence.audit_evidence_packages,
    presence.decision_log_entries,
  ] as const;

  const totalActual = streams.reduce((total, stream) => total + stream.actual_count, 0);
  if (totalActual === 0) {
    return "EMPTY";
  }

  const allExpectedPresent = streams.every((stream) => stream.is_complete);
  const hasUnexpected = streams.some((stream) => {
    const expected = new Set(stream.expected_ids);
    return stream.present_ids.some((id) => !expected.has(id));
  });

  if (allExpectedPresent && !hasUnexpected) {
    return "DEMO_LOADED";
  }

  const hasAnyExpected = streams.some((stream) => {
    const expected = new Set(stream.expected_ids);
    return stream.present_ids.some((id) => expected.has(id));
  });

  if (hasAnyExpected) {
    return "PARTIAL_DEMO_STATE";
  }

  return "POPULATED_NON_DEMO";
}

function expectedIdsFromPayloadRows(rows: readonly { payload_json_text: string }[], idField: string): readonly string[] {
  const ids: string[] = [];
  for (const row of rows) {
    const parsed = JSON.parse(row.payload_json_text) as Record<string, unknown>;
    const idValue = parsed[idField];
    if (typeof idValue === "string") {
      ids.push(idValue);
    }
  }
  return ids;
}

function expectedIdsForContext(contextId: string): {
  readonly emissions_data_records: readonly string[];
  readonly calculation_runs: readonly string[];
  readonly declarations: readonly string[];
  readonly filing_outputs: readonly string[];
  readonly audit_evidence_packages: readonly string[];
  readonly decision_log_entries: readonly string[];
} {
  const payload = buildDemoAtomicPayload(contextId);
  return {
    emissions_data_records: expectedIdsFromPayloadRows(payload.emissions_data_records, "record_id"),
    calculation_runs: expectedIdsFromPayloadRows(payload.calculation_runs, "calculation_id"),
    declarations: expectedIdsFromPayloadRows(payload.declarations, "declaration_id"),
    filing_outputs: expectedIdsFromPayloadRows(payload.filing_outputs, "filing_id"),
    audit_evidence_packages: expectedIdsFromPayloadRows(payload.audit_evidence_packages, "package_id"),
    decision_log_entries: expectedIdsFromPayloadRows(payload.decision_log_entries, "log_id"),
  };
}

export function buildDemoWorkspaceState(input: BuildDemoWorkspaceStateInput): DemoWorkspaceStateResponse {
  const contextEdrs = filterRecordsForContext(input.emissions_data_records, input.currentContextId);
  const contextCalculations = filterRecordsForContext(input.calculation_runs, input.currentContextId);
  const contextDeclarations = filterRecordsForContext(input.declarations, input.currentContextId);
  const contextFilings = filterRecordsForContext(input.filing_outputs, input.currentContextId);
  const contextAudits = filterRecordsForContext(input.audit_evidence_packages, input.currentContextId);
  const contextDecisions = filterRecordsForContext(input.decision_log_entries, input.currentContextId);

  const expected = expectedIdsForContext(input.currentContextId);

  const presence: DemoWorkspaceDatasetPresenceMap = {
    emissions_data_records: buildStreamPresence(
      expected.emissions_data_records,
      collectIds(contextEdrs, "record_id"),
    ),
    calculation_runs: buildStreamPresence(
      expected.calculation_runs,
      collectIds(contextCalculations, "calculation_id"),
    ),
    declarations: buildStreamPresence(
      expected.declarations,
      collectIds(contextDeclarations, "declaration_id"),
    ),
    filing_outputs: buildStreamPresence(
      expected.filing_outputs,
      collectIds(contextFilings, "filing_id"),
    ),
    audit_evidence_packages: buildStreamPresence(
      expected.audit_evidence_packages,
      collectIds(contextAudits, "package_id"),
    ),
    decision_log_entries: buildStreamPresence(
      expected.decision_log_entries,
      collectIds(contextDecisions, "log_id"),
    ),
  };

  return {
    current_context_id: input.currentContextId,
    stream_counts: {
      emissions_data_records: contextEdrs.length,
      calculation_runs: contextCalculations.length,
      declarations: contextDeclarations.length,
      filing_outputs: contextFilings.length,
      audit_evidence_packages: contextAudits.length,
      decision_log_entries: contextDecisions.length,
    },
    demo_dataset_presence: presence,
    runtime_status: classifyRuntimeStatus(presence),
  };
}
