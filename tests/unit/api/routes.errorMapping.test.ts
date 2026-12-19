import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { IncomingMessage, ServerResponse } from "node:http";

const flags = vi.hoisted(() => ({
  throwStorage: false,
  throwUnknown: false,
}));

vi.mock("../../../src/api/storage/SupabaseStore.js", () => {
  class MockStore {
    async append(): Promise<void> {
      if (flags.throwStorage) {
        throw new Error("storage failure");
      }
    }

    async appendWithDecisions(entries: readonly { record: Record<string, unknown> }[]): Promise<void> {
      for (const { record } of entries) await this.append();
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

vi.mock("../../../src/orchestration/routeCreateEDR.js", () => ({
  routeCreateEDR: vi.fn(() => {
    if (flags.throwUnknown) {
      throw new Error("unexpected failure");
    }
    return {
      record_id: "EDR-test00000000000000000000000000001",
      importer_id: "IMP-001",
      supplier_id: "SUP-001",
      declared_value: 100,
      declared_unit: "tonnes",
      declared_source_type: "direct",
      declared_emission_factor: 1.5,
      declared_emission_factor_unit: "tCO2/tonne",
      declared_emission_factor_source: "EU default 2024",
      declared_result_unit: "kg CO2e",
      declaration_timestamp: "2026-01-15T00:00:00Z",
      supersedes_record_id: null,
      superseded_at: null,
    };
  }),
}));

import { handleCreateEdr } from "../../../src/api/routes.js";

function mockReqRaw(body: string): IncomingMessage {
  const buf = Buffer.from(body);
  return {
    headers: {},
    on: (event: string, cb: (chunk?: Buffer) => void) => {
      if (event === "data") cb(buf);
      if (event === "end") cb();
    },
    url: "/api/edr",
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
  flags.throwUnknown = false;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("API deterministic error mapping", () => {
  it("returns INVALID_JSON for malformed JSON", async () => {
    const { response, state } = mockRes();

    await handleCreateEdr(mockReqRaw("{ bad-json"), response);

    expect(state.statusCode).toBe(400);
    expect(JSON.parse(state.body)).toEqual({
      error: {
        code: "INVALID_JSON",
        message: "Invalid JSON",
        request_id: "REQ-UNSPECIFIED",
      },
    });
  });

  it("returns STORAGE_ERROR for storage/env failures", async () => {
    flags.throwStorage = true;
    const { response, state } = mockRes();

    await handleCreateEdr(mockReqRaw(JSON.stringify({ record_id: "EDR-X" })), response);

    expect(state.statusCode).toBe(500);
    expect(JSON.parse(state.body)).toEqual({
      error: {
        code: "STORAGE_ERROR",
        message: "Storage error",
        request_id: "REQ-UNSPECIFIED",
      },
    });
  });

  it("returns INTERNAL_ERROR for unknown thrown failures", async () => {
    flags.throwUnknown = true;
    const { response, state } = mockRes();

    await handleCreateEdr(mockReqRaw(JSON.stringify({ record_id: "EDR-X" })), response);

    expect(state.statusCode).toBe(500);
    expect(JSON.parse(state.body)).toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
        request_id: "REQ-UNSPECIFIED",
      },
    });
  });
});
