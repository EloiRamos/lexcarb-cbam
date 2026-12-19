import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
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
      this.records.set(id, record);
    }

    async appendWithDecisions(
      entries: readonly { record: Record<string, unknown>; decision: Record<string, unknown> }[],
      logs: MockStore,
    ): Promise<void> {
      const current = new Map(this.records);
      const oldLogs = new Map(logs.records);
      try {
        for (const { record, decision } of entries) {
          if (this.records.has(String(record[this.idField])) || logs.records.has(String(decision[logs.idField]))) {
            throw Object.assign(new Error("duplicate key value violates unique constraint"), { code: "23505" });
          }
          await this.append(record);
          await logs.append(decision);
        }
      } catch (error) {
        this.records.clear();
        for (const [id, record] of current) this.records.set(id, record);
        logs.records.clear();
        for (const [id, record] of oldLogs) logs.records.set(id, record);
        throw error;
      }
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

import {
  handleBatchEdr,
  handleCreateEdr,
  handleGetAllDecisions,
} from "../../../src/api/routes.js";

function mockReq(body?: unknown): IncomingMessage {
  const buf = body === undefined ? null : Buffer.from(JSON.stringify(body));
  return {
    on: (event: string, cb: (chunk?: Buffer) => void) => {
      if (event === "data" && buf) cb(buf);
      if (event === "end") cb();
    },
    url: "/",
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

function makeEdrInput(recordId: string, declarationTimestamp: string) {
  return {
    record_id: recordId,
    importer_id: "IMP-001",
    supplier_id: "SUP-001",
    declared_value: 100,
    declared_unit: "tonnes",
    declared_source_type: "direct",
    declared_emission_factor: 1.5,
    declared_emission_factor_unit: "tCO2/tonne",
    declared_emission_factor_source: "EU default 2024",
    declared_result_unit: "kg CO2e",
    declaration_timestamp: declarationTimestamp,
    supersedes_record_id: null,
    superseded_at: null,
  };
}

async function getDecisionLogs(): Promise<readonly Record<string, unknown>[]> {
  const { response, state } = mockRes();
  await handleGetAllDecisions(mockReq(), response);
  return JSON.parse(state.body) as readonly Record<string, unknown>[];
}

beforeEach(() => {
  for (const store of Object.values(stores)) {
    store.records.clear();
  }
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Batch EDR Decision-Log Continuity", () => {
  it("batch create with N EDRs appends N decision-log entries", async () => {
    const input = {
      records: [
        makeEdrInput("EDR-batch-n-0001", "2026-01-01T00:00:00Z"),
        makeEdrInput("EDR-batch-n-0002", "2026-01-02T00:00:00Z"),
        makeEdrInput("EDR-batch-n-0003", "2026-01-03T00:00:00Z"),
      ],
    };

    const { response, state } = mockRes();
    await handleBatchEdr(mockReq(input), response);

    expect(state.statusCode).toBe(201);
    const parsed = JSON.parse(state.body) as { count: number; created: string[] };
    expect(parsed.count).toBe(3);
    expect(parsed.created).toEqual([
      "EDR-batch-n-0001",
      "EDR-batch-n-0002",
      "EDR-batch-n-0003",
    ]);

    const logs = await getDecisionLogs();
    expect(logs).toHaveLength(3);
  });

  it("each batch decision-log entry uses exact log_id pattern DLE-edr-{record_id}", async () => {
    const input = {
      records: [
        makeEdrInput("EDR-batch-id-0001", "2026-02-01T00:00:00Z"),
        makeEdrInput("EDR-batch-id-0002", "2026-02-02T00:00:00Z"),
      ],
    };

    await handleBatchEdr(mockReq(input), mockRes().response);
    const logs = await getDecisionLogs();

    expect(logs.map((l) => l.log_id)).toEqual([
      "DLE-edr-EDR-batch-id-0001",
      "DLE-edr-EDR-batch-id-0002",
    ]);
  });

  it("each batch decision-log timestamp equals matching edr.declaration_timestamp", async () => {
    const input = {
      records: [
        makeEdrInput("EDR-batch-ts-0001", "2026-03-01T01:00:00Z"),
        makeEdrInput("EDR-batch-ts-0002", "2026-03-01T02:00:00Z"),
      ],
    };

    await handleBatchEdr(mockReq(input), mockRes().response);
    const logs = await getDecisionLogs();

    expect(logs.map((l) => l.timestamp)).toEqual([
      "2026-03-01T01:00:00Z",
      "2026-03-01T02:00:00Z",
    ]);
  });

  it("replay of identical batch does not create duplicate decision-log entries", async () => {
    const input = {
      records: [
        makeEdrInput("EDR-batch-dedup-0001", "2026-04-01T01:00:00Z"),
        makeEdrInput("EDR-batch-dedup-0002", "2026-04-01T02:00:00Z"),
      ],
    };

    await handleBatchEdr(mockReq(input), mockRes().response);
    await handleBatchEdr(mockReq(input), mockRes().response);

    const logs = await getDecisionLogs();
    expect(logs).toHaveLength(2);
    expect(logs.map((l) => l.log_id)).toEqual([
      "DLE-edr-EDR-batch-dedup-0001",
      "DLE-edr-EDR-batch-dedup-0002",
    ]);
  });

  it("decision-log append order matches batch input order", async () => {
    const input = {
      records: [
        makeEdrInput("EDR-batch-order-0001", "2026-05-01T01:00:00Z"),
        makeEdrInput("EDR-batch-order-0002", "2026-05-01T02:00:00Z"),
        makeEdrInput("EDR-batch-order-0003", "2026-05-01T03:00:00Z"),
      ],
    };

    await handleBatchEdr(mockReq(input), mockRes().response);

    const logs = await getDecisionLogs();
    expect(logs.map((l) => l.log_id)).toEqual([
      "DLE-edr-EDR-batch-order-0001",
      "DLE-edr-EDR-batch-order-0002",
      "DLE-edr-EDR-batch-order-0003",
    ]);
  });

  it("existing single EDR decision-log behavior remains unchanged", async () => {
    const input = makeEdrInput("EDR-single-unchanged-0001", "2026-06-01T00:00:00Z");
    const { response, state } = mockRes();

    await handleCreateEdr(mockReq(input), response);

    expect(state.statusCode).toBe(200);
    const logs = await getDecisionLogs();
    expect(logs).toHaveLength(1);
    expect(logs[0]?.log_id).toBe("DLE-edr-EDR-single-unchanged-0001");
    expect(logs[0]?.timestamp).toBe("2026-06-01T00:00:00Z");
  });

  it("batch path does not introduce Date.now/new Date runtime clock usage", async () => {
    const dateNowSpy = vi.spyOn(Date, "now");

    const input = {
      records: [
        makeEdrInput("EDR-batch-clock-0001", "2026-07-01T00:00:00Z"),
      ],
    };

    await handleBatchEdr(mockReq(input), mockRes().response);
    expect(dateNowSpy).not.toHaveBeenCalled();

    const source = readFileSync(new URL("../../../src/api/routes.ts", import.meta.url), "utf-8");
    const batchBlockStart = source.indexOf("export async function handleBatchEdr");
    const createBlockStart = source.indexOf("export async function handleCreateEdr");
    const batchBlock = source.slice(batchBlockStart, createBlockStart);
    expect(batchBlock.includes("Date.now")).toBe(false);
    expect(batchBlock.includes("new Date")).toBe(false);
  });

  it("hard-stops when batch-created EDR lacks declaration_timestamp", async () => {
    const input = {
      records: [
        {
          record_id: "EDR-batch-missing-ts-0001",
          importer_id: "IMP-001",
          supplier_id: "SUP-001",
          declared_value: 100,
          declared_unit: "tonnes",
          declared_source_type: "direct",
          declared_emission_factor: 1.5,
          declared_emission_factor_unit: "tCO2/tonne",
          declared_emission_factor_source: "EU default 2024",
          declared_result_unit: "kg CO2e",
          supersedes_record_id: null,
          superseded_at: null,
        },
      ],
    };

    const { response, state } = mockRes();
    await handleBatchEdr(mockReq(input), response);

    expect(state.statusCode).toBe(500);
    expect(JSON.parse(state.body)).toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
        request_id: "REQ-UNSPECIFIED",
      },
    });

    const logs = await getDecisionLogs();
    expect(logs).toHaveLength(0);
  });

  it("returns INVALID_REQUEST_BODY when records is missing", async () => {
    const { response, state } = mockRes();
    await handleBatchEdr(mockReq({}), response);

    expect(state.statusCode).toBe(400);
    expect(JSON.parse(state.body)).toEqual({
      error: {
        code: "INVALID_REQUEST_BODY",
        message: "Invalid request body",
        request_id: "REQ-UNSPECIFIED",
      },
    });
  });

  it("returns INVALID_REQUEST_BODY when records is not an array", async () => {
    const { response, state } = mockRes();
    await handleBatchEdr(mockReq({ records: {} }), response);

    expect(state.statusCode).toBe(400);
    expect(JSON.parse(state.body)).toEqual({
      error: {
        code: "INVALID_REQUEST_BODY",
        message: "Invalid request body",
        request_id: "REQ-UNSPECIFIED",
      },
    });
  });
});
