import { beforeEach, describe, expect, it, vi } from "vitest";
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
  handleRecordDecision,
  handleRecordAuthorization,
  handleRecordOverride,
} from "../../../src/api/routes.js";

function mockReq(body: unknown): IncomingMessage {
  const buf = Buffer.from(JSON.stringify(body));
  return {
    headers: {},
    on: (event: string, cb: (chunk?: Buffer) => void) => {
      if (event === "data") cb(buf);
      if (event === "end") cb();
    },
    url: "/",
  } as unknown as IncomingMessage;
}

function mockRes(): { response: ServerResponse; state: { statusCode: number; body: string } } {
  const state = { statusCode: 200, body: "" };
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

function expectInvalidRequestBody(state: { statusCode: number; body: string }): void {
  expect(state.statusCode).toBe(400);
  expect(JSON.parse(state.body)).toEqual({
    error: {
      code: "INVALID_REQUEST_BODY",
      message: "Invalid request body",
      request_id: "REQ-UNSPECIFIED",
    },
  });
}

beforeEach(() => {
  for (const store of Object.values(stores)) {
    store.records.clear();
  }
  stores.filing_outputs.records.set("FO-SYNTHETIC", { filing_id: "FO-SYNTHETIC" });
});

describe("governance decision request guards", () => {
  it("POST /api/governance/decision with {} returns 400 INVALID_REQUEST_BODY", async () => {
    const { response, state } = mockRes();

    await handleRecordDecision(mockReq({}), response);

    expectInvalidRequestBody(state);
  });

  it("decision payload with empty required strings returns 400 INVALID_REQUEST_BODY", async () => {
    const { response, state } = mockRes();

    await handleRecordDecision(mockReq({
      log_id: "   ",
      action_type: "review",
      actor_role: "auditor",
      action_description: "ready",
      timestamp: "2026-05-02T00:00:00Z",
      justification_text: null,
      entity_reference_id: null,
      entity_reference_type: null,
    }), response);

    expectInvalidRequestBody(state);
  });

  it("valid decision payload still succeeds", async () => {
    stores.filing_outputs.records.set("FO-001", { filing_id: "FO-001" });
    const { response, state } = mockRes();

    await handleRecordDecision(mockReq({
      log_id: "HUMAN-GUARD-0001",
      action_type: "review",
      actor_role: "auditor",
      action_description: "Production gate review",
      timestamp: "2026-05-02T00:00:00Z",
      justification_text: null,
      entity_reference_id: "FO-001",
      entity_reference_type: "FilingOutput",
    }), response);

    expect(state.statusCode).toBe(200);
    expect(JSON.parse(state.body)).toEqual({
      log_id: "HUMAN-GUARD-0001",
      action_type: "review",
      actor_role: "auditor",
      action_description: "Production gate review",
      timestamp: "2026-05-02T00:00:00Z",
      justification_text: null,
      entity_reference_id: "FO-001",
      entity_reference_type: "FilingOutput",
    });
  });
});

describe("governance authorization request guards", () => {
  it("POST /api/governance/authorization with {} returns 400 INVALID_REQUEST_BODY", async () => {
    const { response, state } = mockRes();

    await handleRecordAuthorization(mockReq({}), response);

    expectInvalidRequestBody(state);
  });

  it("authorization payload with empty required strings returns 400 INVALID_REQUEST_BODY", async () => {
    const valid = {
      authorization_id: "AUTH-GUARD-0001",
      actor_role: "approver",
      action_type: "sign_off",
      target_entity_id: "FO-SYNTHETIC",
      target_entity_type: "FilingOutput",
      timestamp: "2026-05-02T00:00:00Z",
    };
    for (const field of Object.keys(valid)) {
      const { response, state } = mockRes();
      await handleRecordAuthorization(mockReq({ ...valid, [field]: "" }), response);
      expectInvalidRequestBody(state);
    }
  });

  it("valid authorization payload still succeeds", async () => {
    const { response, state } = mockRes();

    await handleRecordAuthorization(mockReq({
      authorization_id: "AUTH-GUARD-0002",
      actor_role: "approver",
      action_type: "sign_off",
      target_entity_id: "FO-SYNTHETIC",
      target_entity_type: "FilingOutput",
      timestamp: "2026-05-02T00:00:00Z",
    }), response);

    expect(state.statusCode).toBe(200);
    expect(JSON.parse(state.body)).toEqual({
      authorization_id: "AUTH-GUARD-0002",
      actor_role: "approver",
      action_type: "sign_off",
      target_entity_id: "FO-SYNTHETIC",
      target_entity_type: "FilingOutput",
      timestamp: "2026-05-02T00:00:00Z",
    });
  });
});

describe("governance override request guards", () => {
  it("POST /api/governance/override with {} returns 400 INVALID_REQUEST_BODY", async () => {
    const { response, state } = mockRes();

    await handleRecordOverride(mockReq({}), response);

    expectInvalidRequestBody(state);
  });

  it("override payload with empty required strings returns 400 INVALID_REQUEST_BODY", async () => {
    const valid = {
      override_id: "OVR-GUARD-0001",
      actor_role: "reviewer",
      justification_text: "manual correction",
      target_entity_id: "FO-SYNTHETIC",
      target_entity_type: "FilingOutput",
      timestamp: "2026-05-02T00:00:00Z",
    };
    for (const field of Object.keys(valid)) {
      const { response, state } = mockRes();
      await handleRecordOverride(mockReq({ ...valid, [field]: "" }), response);
      expectInvalidRequestBody(state);
    }
  });

  it("valid override payload still succeeds", async () => {
    const { response, state } = mockRes();

    await handleRecordOverride(mockReq({
      override_id: "OVR-GUARD-0002",
      actor_role: "reviewer",
      justification_text: "manual correction",
      target_entity_id: "FO-SYNTHETIC",
      target_entity_type: "FilingOutput",
      timestamp: "2026-05-02T00:00:00Z",
    }), response);

    expect(state.statusCode).toBe(200);
    expect(JSON.parse(state.body)).toEqual({
      override_id: "OVR-GUARD-0002",
      actor_role: "reviewer",
      justification_text: "manual correction",
      target_entity_id: "FO-SYNTHETIC",
      target_entity_type: "FilingOutput",
      timestamp: "2026-05-02T00:00:00Z",
    });
  });
});
