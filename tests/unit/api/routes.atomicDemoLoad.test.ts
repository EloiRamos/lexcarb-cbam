import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { IncomingMessage, ServerResponse } from "node:http";
import { readFileSync } from "node:fs";

const flags = vi.hoisted(() => ({
  throwStorage: false,
  runtimeStatus: "EMPTY" as "EMPTY" | "DEMO_LOADED",
  atomicCalls: 0,
}));

vi.mock("../../../src/api/storage/SupabaseStore.js", () => {
  class MockStore {
    async append(): Promise<void> {
      return;
    }

    async getAll(): Promise<readonly Record<string, unknown>[]> {
      return [];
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
      flags.atomicCalls += 1;
      if (flags.throwStorage) {
        throw new Error("supabase rpc failure");
      }
    }
  }

  return { SupabaseAtomicDemoLoad: MockAtomicStore };
});

vi.mock("../../../src/api/demo/buildDemoAtomicPayload.js", () => ({
  buildDemoAtomicPayload: vi.fn(() => ({
    emissions_data_records: [{ id_field_value: "EDR-1" }],
    calculation_runs: [{ id_field_value: "CR-1" }],
    declarations: [{ id_field_value: "PD-1" }],
    filing_outputs: [{ id_field_value: "FO-1" }],
    audit_evidence_packages: [{ id_field_value: "AEP-1" }],
    decision_log_entries: [{ id_field_value: "DLE-1" }],
  })),
  summarizeDemoAtomicPayload: vi.fn(() => ({
    emissions_data_records: { count: 1, ids: ["EDR-1"] },
    calculation_runs: { count: 1, ids: ["CR-1"] },
    declarations: { count: 1, ids: ["PD-1"] },
    filing_outputs: { count: 1, ids: ["FO-1"] },
    audit_evidence_packages: { count: 1, ids: ["AEP-1"] },
    decision_log_entries: { count: 1, ids: ["DLE-1"] },
  })),
}));

vi.mock("../../../src/api/demo/buildDemoWorkspaceState.js", () => ({
  getCurrentDemoContextId: vi.fn(() => "DEMO_RUN_0001"),
  advanceDemoContextId: vi.fn(() => "DEMO_RUN_0002"),
  buildDemoWorkspaceState: vi.fn(() => ({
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
      emissions_data_records: { expected_count: 1, actual_count: 0, expected_ids: ["EDR-1"], present_ids: [], is_complete: false },
      calculation_runs: { expected_count: 1, actual_count: 0, expected_ids: ["CR-1"], present_ids: [], is_complete: false },
      declarations: { expected_count: 1, actual_count: 0, expected_ids: ["PD-1"], present_ids: [], is_complete: false },
      filing_outputs: { expected_count: 1, actual_count: 0, expected_ids: ["FO-1"], present_ids: [], is_complete: false },
      audit_evidence_packages: { expected_count: 1, actual_count: 0, expected_ids: ["AEP-1"], present_ids: [], is_complete: false },
      decision_log_entries: { expected_count: 1, actual_count: 0, expected_ids: ["DLE-1"], present_ids: [], is_complete: false },
    },
    runtime_status: flags.runtimeStatus,
  })),
}));

import { handleDemoLoadAtomic } from "../../../src/api/routes.js";

function mockReqRaw(body: string): IncomingMessage {
  const buf = Buffer.from(body);
  return {
    headers: {},
    on: (event: string, cb: (chunk?: Buffer) => void) => {
      if (event === "data") cb(buf);
      if (event === "end") cb();
    },
    url: "/api/demo-load-atomic",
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

beforeEach(() => {
  flags.throwStorage = false;
  flags.runtimeStatus = "EMPTY";
  flags.atomicCalls = 0;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("demo-load-atomic route", () => {
  it("returns deterministic success summary", async () => {
    const { response, state } = mockRes();

    await handleDemoLoadAtomic(mockReqRaw("{}"), response);

    expect(state.statusCode).toBe(201);
    expect(JSON.parse(state.body)).toEqual({
      emissions_data_records: { count: 1, ids: ["EDR-1"] },
      calculation_runs: { count: 1, ids: ["CR-1"] },
      declarations: { count: 1, ids: ["PD-1"] },
      filing_outputs: { count: 1, ids: ["FO-1"] },
      audit_evidence_packages: { count: 1, ids: ["AEP-1"] },
      decision_log_entries: { count: 1, ids: ["DLE-1"] },
    });
    expect(flags.atomicCalls).toBe(1);
  });

  it("returns INVALID_JSON for malformed JSON", async () => {
    const { response, state } = mockRes();

    await handleDemoLoadAtomic(mockReqRaw("{bad-json"), response);

    expect(state.statusCode).toBe(400);
    expect(JSON.parse(state.body)).toEqual({
      error: {
        code: "INVALID_JSON",
        message: "Invalid JSON",
        request_id: "REQ-UNSPECIFIED",
      },
    });
  });

  it("returns INVALID_REQUEST_BODY for non-empty object body", async () => {
    const { response, state } = mockRes();

    await handleDemoLoadAtomic(mockReqRaw('{"unexpected":true}'), response);

    expect(state.statusCode).toBe(400);
    expect(JSON.parse(state.body)).toEqual({
      error: {
        code: "INVALID_REQUEST_BODY",
        message: "Invalid request body",
        request_id: "REQ-UNSPECIFIED",
      },
    });
  });

  it("maps RPC failures to STORAGE_ERROR", async () => {
    flags.throwStorage = true;
    const { response, state } = mockRes();

    await handleDemoLoadAtomic(mockReqRaw("{}"), response);

    expect(state.statusCode).toBe(500);
    expect(JSON.parse(state.body)).toEqual({
      error: {
        code: "STORAGE_ERROR",
        message: "Storage error",
        request_id: "REQ-UNSPECIFIED",
      },
    });
  });

  it("rejects duplicate load when current context already has canonical dataset", async () => {
    flags.runtimeStatus = "DEMO_LOADED";
    const { response, state } = mockRes();

    await handleDemoLoadAtomic(mockReqRaw("{}"), response);

    expect(state.statusCode).toBe(409);
    expect(JSON.parse(state.body)).toEqual({
      error: {
        code: "DUPLICATE_RECORD_ID",
        message: "Record ID already exists",
        request_id: "REQ-UNSPECIFIED",
      },
    });
    expect(flags.atomicCalls).toBe(0);
  });

  it("does not use runtime clock in handler path", async () => {
    const dateNowSpy = vi.spyOn(Date, "now");

    await handleDemoLoadAtomic(mockReqRaw("{}"), mockRes().response);

    expect(dateNowSpy).not.toHaveBeenCalled();

    const source = readFileSync(new URL("../../../src/api/routes.ts", import.meta.url), "utf-8");
    const start = source.indexOf("export async function handleDemoLoadAtomic");
    const end = source.indexOf("export async function handleExportZip", start);
    const block = source.slice(start, end);
    expect(block.includes("Date.now")).toBe(false);
    expect(block.includes("new Date")).toBe(false);
  });
});
