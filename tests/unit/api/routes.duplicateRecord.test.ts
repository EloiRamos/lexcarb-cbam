import { describe, it, expect, vi, beforeEach } from "vitest";
import type { IncomingMessage, ServerResponse } from "node:http";

const { stores } = vi.hoisted(() => ({
  stores: {} as Record<string, { records: Map<string, Record<string, unknown>>; idField: string }>,
}));

vi.mock("../../../src/api/storage/SupabaseStore.js", () => {
  class MockStore {
    private records: Map<string, Record<string, unknown>>;
    private idField: string;

    constructor(tableName: string, idField: string) {
      this.idField = idField;
      if (!stores[tableName]) {
        stores[tableName] = { records: new Map(), idField };
      }
      this.records = stores[tableName].records;
    }

    async append(record: Record<string, unknown>): Promise<void> {
      const id = String(record[this.idField] ?? "");
      if (this.records.has(id)) {
        const duplicateError = new Error('duplicate key value violates unique constraint "emissions_data_records_pkey"');
        (duplicateError as Error & { code: string }).code = "23505";
        throw duplicateError;
      }
      this.records.set(id, record);
    }

    async appendWithDecisions(entries: readonly { record: Record<string, unknown> }[]): Promise<void> {
      for (const { record } of entries) await this.append(record);
    }

    async getAll(): Promise<readonly Record<string, unknown>[]> {
      return Array.from(this.records.values());
    }

    async getById(id: string): Promise<Record<string, unknown> | undefined> {
      return this.records.get(id);
    }

    async getByIds(ids: readonly string[]): Promise<readonly Record<string, unknown>[]> {
      return ids.map((id) => this.records.get(id)).filter((r): r is Record<string, unknown> => r !== undefined);
    }
  }

  return { SupabaseStore: MockStore };
});

import { handleCreateEdr } from "../../../src/api/routes.js";

function mockReq(body: unknown): IncomingMessage {
  const buf = Buffer.from(JSON.stringify(body));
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

function makeEdrInput() {
  return {
    record_id: "EDR-duplicate-test-0001",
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
}

beforeEach(() => {
  for (const store of Object.values(stores)) {
    store.records.clear();
  }
});

describe("duplicate EDR insert deterministic mapping", () => {
  it("returns 409 DUPLICATE_RECORD_ID with stable envelope on duplicate record_id", async () => {
    const input = makeEdrInput();

    const first = mockRes();
    await handleCreateEdr(mockReq(input), first.response);
    expect(first.state.statusCode).toBe(200);

    const second = mockRes();
    await handleCreateEdr(mockReq(input), second.response);

    expect(second.state.statusCode).toBe(409);
    expect(JSON.parse(second.state.body)).toEqual({
      error: {
        code: "DUPLICATE_RECORD_ID",
        message: "Record ID already exists",
        request_id: "REQ-UNSPECIFIED",
      },
    });
  });
});
