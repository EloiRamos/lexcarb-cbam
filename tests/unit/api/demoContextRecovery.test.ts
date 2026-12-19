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

import { handleDemoResetRuntime, handleGetDemoWorkspaceState, initializeDemoRuntime } from "../../../src/api/routes.js";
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

function appendContextRows(contextId: string): void {
  const payload = buildDemoAtomicPayload(contextId);

  mockDb.tables.emissions_data_records = [
    ...mockDb.tables.emissions_data_records,
    ...payload.emissions_data_records.map((row) => JSON.parse(row.payload_json_text)),
  ];
  mockDb.tables.calculation_runs = [
    ...mockDb.tables.calculation_runs,
    ...payload.calculation_runs.map((row) => JSON.parse(row.payload_json_text)),
  ];
  mockDb.tables.declarations = [
    ...mockDb.tables.declarations,
    ...payload.declarations.map((row) => JSON.parse(row.payload_json_text)),
  ];
  mockDb.tables.filing_outputs = [
    ...mockDb.tables.filing_outputs,
    ...payload.filing_outputs.map((row) => JSON.parse(row.payload_json_text)),
  ];
  mockDb.tables.audit_evidence_packages = [
    ...mockDb.tables.audit_evidence_packages,
    ...payload.audit_evidence_packages.map((row) => JSON.parse(row.payload_json_text)),
  ];
  mockDb.tables.decision_log_entries = [
    ...mockDb.tables.decision_log_entries,
    ...payload.decision_log_entries.map((row) => JSON.parse(row.payload_json_text)),
  ];
}

describe("demo runtime context initialization from database on server restart", () => {
  beforeEach(() => {
    mockDb.reset();
    resetDemoRuntimeContextForTests();
  });

  it("initializeDemoRuntime scans records and sets context to highest existing sequence", async () => {
    // Simulate records from previous server sessions: DEMO_RUN_0001 through DEMO_RUN_0005
    appendContextRows("DEMO_RUN_0001");
    appendContextRows("DEMO_RUN_0002");
    appendContextRows("DEMO_RUN_0003");
    appendContextRows("DEMO_RUN_0004");
    appendContextRows("DEMO_RUN_0005");

    // Simulate server restart: counter resets to 1
    resetDemoRuntimeContextForTests();

    // Initialization scans DB and finds max sequence = 5
    await initializeDemoRuntime();

    // Current context should be DEMO_RUN_0005 (the highest existing)
    const { response, state } = mockRes();
    await handleGetDemoWorkspaceState(mockReqRaw("{}", "/api/demo-workspace-state"), response);

    const parsed = JSON.parse(state.body) as Record<string, any>;
    expect(parsed["current_context_id"]).toBe("DEMO_RUN_0005");
    expect(parsed["runtime_status"]).toBe("DEMO_LOADED");
    expect(parsed["stream_counts"]["emissions_data_records"]).toBe(5);
  });

  it("reset after initialization advances past all existing records and returns EMPTY", async () => {
    // Seed records for contexts 1-5
    appendContextRows("DEMO_RUN_0001");
    appendContextRows("DEMO_RUN_0002");
    appendContextRows("DEMO_RUN_0003");
    appendContextRows("DEMO_RUN_0004");
    appendContextRows("DEMO_RUN_0005");

    // Simulate server restart + initialization
    resetDemoRuntimeContextForTests();
    await initializeDemoRuntime();

    // Now reset: should advance to DEMO_RUN_0006 (no records for 0006)
    const { response, state } = mockRes();
    await handleDemoResetRuntime(mockReqRaw("{}", "/api/demo-reset-runtime"), response);

    const parsed = JSON.parse(state.body) as Record<string, any>;
    expect(parsed["current_context_id"]).toBe("DEMO_RUN_0006");
    expect(parsed["runtime_status"]).toBe("EMPTY");
    expect(parsed["stream_counts"]["emissions_data_records"]).toBe(0);
  });

  it("initializeDemoRuntime defaults to 1 when no records exist", async () => {
    // No records in DB
    await initializeDemoRuntime();

    const { response, state } = mockRes();
    await handleGetDemoWorkspaceState(mockReqRaw("{}", "/api/demo-workspace-state"), response);

    const parsed = JSON.parse(state.body) as Record<string, any>;
    expect(parsed["current_context_id"]).toBe("DEMO_RUN_0001");
    expect(parsed["runtime_status"]).toBe("EMPTY");
  });

  it("initializeDemoRuntime handles gaps in context sequences", async () => {
    // Records exist for contexts 1, 3, 7 (with gaps at 2, 4, 5, 6)
    appendContextRows("DEMO_RUN_0001");
    appendContextRows("DEMO_RUN_0003");
    appendContextRows("DEMO_RUN_0007");

    resetDemoRuntimeContextForTests();
    await initializeDemoRuntime();

    // Should initialize to max (7)
    const { response: wsRes, state: wsState } = mockRes();
    await handleGetDemoWorkspaceState(mockReqRaw("{}", "/api/demo-workspace-state"), wsRes);

    const wsParsed = JSON.parse(wsState.body) as Record<string, any>;
    expect(wsParsed["current_context_id"]).toBe("DEMO_RUN_0007");

    // Reset should advance to 8 → EMPTY
    const { response: resetRes, state: resetState } = mockRes();
    await handleDemoResetRuntime(mockReqRaw("{}", "/api/demo-reset-runtime"), resetRes);

    const resetParsed = JSON.parse(resetState.body) as Record<string, any>;
    expect(resetParsed["current_context_id"]).toBe("DEMO_RUN_0008");
    expect(resetParsed["runtime_status"]).toBe("EMPTY");
  });
});
