import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IncomingMessage, ServerResponse } from "node:http";

const mockDb = vi.hoisted(() => {
  const tables: Record<string, readonly Record<string, unknown>[]> = {
    emissions_data_records: [],
    calculation_runs: [],
    declarations: [],
    filing_outputs: [],
    audit_evidence_packages: [],
    decision_log_entries: [],
    authorization_records: [],
    override_justification_records: [],
  };

  return {
    tables,
    reset(): void {
      for (const key of Object.keys(tables)) {
        tables[key] = [];
      }
    },
  };
});

vi.mock("../../../src/api/storage/SupabaseStore.js", () => {
  class MockStore {
    private readonly tableName: string;

    constructor(tableName: string) {
      this.tableName = tableName;
    }

    async append(): Promise<void> {
      return;
    }

    async getAll(): Promise<readonly Record<string, unknown>[]> {
      return mockDb.tables[this.tableName] ?? [];
    }

    async getById(): Promise<Record<string, unknown> | undefined> {
      return undefined;
    }

    async getByIds(): Promise<readonly Record<string, unknown>[]> {
      return [];
    }
  }

  return { SupabaseStore: MockStore };
});

vi.mock("../../../src/api/storage/SupabaseAtomicDemoLoad.js", () => {
  class MockAtomicStore {
    async executeAtomicDemoLoad(): Promise<void> {
      return;
    }
  }

  return { SupabaseAtomicDemoLoad: MockAtomicStore };
});

import { handleDemoResetRuntime, handleGetDemoWorkspaceState } from "../../../src/api/routes.js";
import { buildDemoAtomicPayload } from "../../../src/api/demo/buildDemoAtomicPayload.js";
import { resetDemoRuntimeContextForTests } from "../../../src/api/demo/buildDemoWorkspaceState.js";

function mockReqRaw(body: string, url: string): IncomingMessage {
  const buf = Buffer.from(body);
  return {
    headers: {},
    url,
    on: (event: string, cb: (chunk?: Buffer) => void) => {
      if (event === "data") cb(buf);
      if (event === "end") cb();
    },
  } as unknown as IncomingMessage;
}

function mockRes() {
  const state = { body: "", statusCode: 200 };
  const response = {
    writeHead: (code: number) => {
      state.statusCode = code;
    },
    end: (data: string) => {
      state.body = data;
    },
  } as unknown as ServerResponse;
  return { response, state };
}

function seedContextRows(contextId: string): void {
  const payload = buildDemoAtomicPayload(contextId);

  mockDb.tables.emissions_data_records = payload.emissions_data_records.map((row) => JSON.parse(row.payload_json_text));
  mockDb.tables.calculation_runs = payload.calculation_runs.map((row) => JSON.parse(row.payload_json_text));
  mockDb.tables.declarations = payload.declarations.map((row) => JSON.parse(row.payload_json_text));
  mockDb.tables.filing_outputs = payload.filing_outputs.map((row) => JSON.parse(row.payload_json_text));
  mockDb.tables.audit_evidence_packages = payload.audit_evidence_packages.map((row) => JSON.parse(row.payload_json_text));
  mockDb.tables.decision_log_entries = payload.decision_log_entries.map((row) => JSON.parse(row.payload_json_text));
}

describe("demo runtime state routes", () => {
  beforeEach(() => {
    mockDb.reset();
    resetDemoRuntimeContextForTests();
  });

  it("returns EMPTY state for initial context with no scoped records", async () => {
    const { response, state } = mockRes();

    await handleGetDemoWorkspaceState(mockReqRaw("{}", "/api/demo-workspace-state"), response);

    expect(state.statusCode).toBe(200);
    expect(JSON.parse(state.body)).toEqual({
      current_context_id: "DEMO_RUN_0001",
      stream_counts: {
        emissions_data_records: 0,
        calculation_runs: 0,
        declarations: 0,
        filing_outputs: 0,
        audit_evidence_packages: 0,
        decision_log_entries: 0,
      },
      demo_dataset_presence: {
        emissions_data_records: { expected_count: 5, actual_count: 0, expected_ids: ["EDR-00000000000000000000000000000001", "EDR-00000000000000000000000000000002", "EDR-00000000000000000000000000000003", "EDR-00000000000000000000000000000004", "EDR-00000000000000000000000000000005"], present_ids: [], is_complete: false },
        calculation_runs: { expected_count: 1, actual_count: 0, expected_ids: ["CR-00000000000000000000000000000001"], present_ids: [], is_complete: false },
        declarations: { expected_count: 1, actual_count: 0, expected_ids: ["PD-00000000000000000000000000000001"], present_ids: [], is_complete: false },
        filing_outputs: { expected_count: 1, actual_count: 0, expected_ids: ["FO-00000000000000000000000000000001"], present_ids: [], is_complete: false },
        audit_evidence_packages: { expected_count: 1, actual_count: 0, expected_ids: ["AEP-00000000000000000000000000000001"], present_ids: [], is_complete: false },
        decision_log_entries: { expected_count: 9, actual_count: 0, expected_ids: ["DLE-edr-EDR-00000000000000000000000000000001", "DLE-edr-EDR-00000000000000000000000000000002", "DLE-edr-EDR-00000000000000000000000000000003", "DLE-edr-EDR-00000000000000000000000000000004", "DLE-edr-EDR-00000000000000000000000000000005", "DLE-calc-CR-00000000000000000000000000000001", "DLE-decl-PD-00000000000000000000000000000001", "DLE-filing-FO-00000000000000000000000000000001", "DLE-audit-AEP-00000000000000000000000000000001"], present_ids: [], is_complete: false },
      },
      runtime_status: "EMPTY",
    });
  });

  it("returns DEMO_LOADED when full scoped dataset exists for current context", async () => {
    seedContextRows("DEMO_RUN_0001");

    const { response, state } = mockRes();
    await handleGetDemoWorkspaceState(mockReqRaw("{}", "/api/demo-workspace-state"), response);

    const parsed = JSON.parse(state.body) as Record<string, any>;
    expect(parsed["current_context_id"]).toBe("DEMO_RUN_0001");
    expect(parsed["runtime_status"]).toBe("DEMO_LOADED");
    expect(parsed["stream_counts"]).toEqual({
      emissions_data_records: 5,
      calculation_runs: 1,
      declarations: 1,
      filing_outputs: 1,
      audit_evidence_packages: 1,
      decision_log_entries: 9,
    });
  });

  it("logical reset advances context and does not mutate persisted rows", async () => {
    seedContextRows("DEMO_RUN_0001");

    const before = {
      edr: mockDb.tables.emissions_data_records.length,
      calc: mockDb.tables.calculation_runs.length,
      decl: mockDb.tables.declarations.length,
      filing: mockDb.tables.filing_outputs.length,
      audit: mockDb.tables.audit_evidence_packages.length,
      decision: mockDb.tables.decision_log_entries.length,
    };

    const { response, state } = mockRes();
    await handleDemoResetRuntime(mockReqRaw("{}", "/api/demo-reset-runtime"), response);

    expect(state.statusCode).toBe(200);
    expect(JSON.parse(state.body)).toEqual(expect.objectContaining({
      current_context_id: "DEMO_RUN_0002",
      runtime_status: "EMPTY",
      stream_counts: {
        emissions_data_records: 0,
        calculation_runs: 0,
        declarations: 0,
        filing_outputs: 0,
        audit_evidence_packages: 0,
        decision_log_entries: 0,
      },
    }));

    expect(mockDb.tables.emissions_data_records.length).toBe(before.edr);
    expect(mockDb.tables.calculation_runs.length).toBe(before.calc);
    expect(mockDb.tables.declarations.length).toBe(before.decl);
    expect(mockDb.tables.filing_outputs.length).toBe(before.filing);
    expect(mockDb.tables.audit_evidence_packages.length).toBe(before.audit);
    expect(mockDb.tables.decision_log_entries.length).toBe(before.decision);
  });
});
