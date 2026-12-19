import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IncomingMessage, ServerResponse } from "node:http";

const mockDb = vi.hoisted(() => {
  const idFieldByTable: Record<string, string> = {
    emissions_data_records: "record_id",
    calculation_runs: "calculation_id",
    declarations: "declaration_id",
    filing_outputs: "filing_id",
    audit_evidence_packages: "package_id",
    decision_log_entries: "log_id",
    authorization_records: "authorization_id",
    override_justification_records: "override_id",
  };

  type TableState = {
    idField: string;
    nextSeq: number;
    rows: Array<Record<string, unknown>>;
  };

  const tables: Record<string, TableState> = Object.fromEntries(
    Object.entries(idFieldByTable).map(([table, idField]) => [table, { idField, nextSeq: 1, rows: [] }]),
  );

  function reset(): void {
    for (const state of Object.values(tables)) {
      state.rows = [];
      state.nextSeq = 1;
    }
  }

  function cloneTables(): Record<string, TableState> {
    return Object.fromEntries(Object.entries(tables).map(([name, state]) => [
      name,
      {
        idField: state.idField,
        nextSeq: state.nextSeq,
        rows: state.rows.map((row) => ({ ...row })),
      },
    ]));
  }

  function restoreTables(snapshot: Record<string, TableState>): void {
    for (const [name, state] of Object.entries(snapshot)) {
      tables[name] = {
        idField: state.idField,
        nextSeq: state.nextSeq,
        rows: state.rows.map((row) => ({ ...row })),
      };
    }
  }

  return { tables, reset, cloneTables, restoreTables };
});

vi.mock("@supabase/supabase-js", () => {
  function createClient() {
    return {
      from(tableName: string) {
        const table = mockDb.tables[tableName];
        if (!table) {
          throw new Error(`Unknown table: ${tableName}`);
        }

        return {
          async insert(input: Record<string, unknown>) {
            const row = { ...input };
            const idValue = row[table.idField];
            if (typeof idValue !== "string") {
              return { error: { message: `missing id field ${table.idField}` } };
            }
            if (table.rows.some((existing) => existing[table.idField] === idValue)) {
              return { error: { message: "duplicate key value violates unique constraint", code: "23505" } };
            }
            table.rows.push({ ...row, insert_seq: table.nextSeq++ });
            return { error: null };
          },

          select(_columns: string) {
            const queryState: {
              eqField?: string;
              eqValue?: unknown;
              limitValue?: number;
              sequenceAfter?: number;
              orderField?: string;
              ascending?: boolean;
            } = {};

            const materialize = (): Record<string, unknown>[] => {
              let rows = [...table.rows];
              if (queryState.eqField !== undefined) {
                rows = rows.filter((row) => row[queryState.eqField!] === queryState.eqValue);
              }
              if (queryState.sequenceAfter !== undefined) {
                rows = rows.filter((row) => Number(row.insert_seq) > queryState.sequenceAfter!);
              }
              if (queryState.orderField) {
                const field = queryState.orderField;
                const direction = queryState.ascending === false ? -1 : 1;
                rows.sort((a, b) => direction * (Number(a[field]) - Number(b[field])));
              }
              if (typeof queryState.limitValue === "number") {
                rows = rows.slice(0, queryState.limitValue);
              }
              return rows;
            };

            const api = {
              eq(field: string, value: unknown) {
                queryState.eqField = field;
                queryState.eqValue = value;
                return api;
              },
              limit(value: number) {
                queryState.limitValue = value;
                return api;
              },
              async maybeSingle() {
                const rows = materialize();
                return { data: rows[0] ?? null, error: null };
              },
              gt(_field: string, value: number) {
                queryState.sequenceAfter = value;
                return api;
              },
              order(field: string, opts?: { ascending?: boolean }) {
                queryState.orderField = field;
                queryState.ascending = opts?.ascending !== false;
                return api;
              },
              then(resolve: (result: { data: Record<string, unknown>[]; error: null }) => unknown) {
                return Promise.resolve(resolve({ data: materialize(), error: null }));
              },
            };

            return api;
          },
        };
      },

      async rpc(name: string, args: { p_payload: Record<string, unknown> }) {
        if (name !== "lexcarb_demo_load_atomic") {
          return { data: null, error: { message: `Unknown RPC ${name}` } };
        }

        const snapshot = mockDb.cloneTables();

        const insertAtomicRows = (
          tableName: string,
          payloadKey: string,
        ): { error: null } | { error: { message: string; code?: string } } => {
          const table = mockDb.tables[tableName];
          const rows = args.p_payload[payloadKey] as readonly Record<string, unknown>[] | undefined;
          for (const row of rows ?? []) {
            const idValue = row["id_field_value"];
            if (typeof idValue !== "string") {
              return { error: { message: `missing id_field_value for ${tableName}` } };
            }
            if (table.rows.some((existing) => existing[table.idField] === idValue)) {
              return { error: { message: "duplicate key value violates unique constraint", code: "23505" } };
            }

            table.rows.push({
              [table.idField]: idValue,
              payload_json_text: row["payload_json_text"],
              created_at_text: row["created_at_text"],
              supersedes_record_id: row["supersedes_record_id"],
              superseded_at_text: row["superseded_at_text"],
              insert_seq: table.nextSeq++,
            });
          }

          return { error: null };
        };

        const steps: Array<{ table: string; key: string }> = [
          { table: "emissions_data_records", key: "emissions_data_records" },
          { table: "calculation_runs", key: "calculation_runs" },
          { table: "declarations", key: "declarations" },
          { table: "filing_outputs", key: "filing_outputs" },
          { table: "audit_evidence_packages", key: "audit_evidence_packages" },
          { table: "decision_log_entries", key: "decision_log_entries" },
        ];

        for (const step of steps) {
          const result = insertAtomicRows(step.table, step.key);
          if (result.error) {
            mockDb.restoreTables(snapshot);
            return { data: null, error: result.error };
          }
        }

        return { data: { ok: true }, error: null };
      },
    };
  }

  return { createClient };
});

import {
  handleDemoLoadAtomic,
  handleDemoResetRuntime,
  handleGetDemoWorkspaceState,
  handleGetAllEdrs,
} from "../../../src/api/routes.js";
import { resetDemoRuntimeContextForTests } from "../../../src/api/demo/buildDemoWorkspaceState.js";

function mockReqRaw(body: string, url: string): IncomingMessage {
  const buf = Buffer.from(body);
  return {
    headers: {},
    on: (event: string, cb: (chunk?: Buffer) => void) => {
      if (event === "data") cb(buf);
      if (event === "end") cb();
    },
    url,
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

async function readWorkspaceState(): Promise<Record<string, unknown>> {
  const { response, state } = mockRes();
  await handleGetDemoWorkspaceState(mockReqRaw("{}", "/api/demo-workspace-state"), response);
  expect(state.statusCode).toBe(200);
  return JSON.parse(state.body) as Record<string, unknown>;
}

describe("demo runtime hardening integration", () => {
  beforeEach(() => {
    mockDb.reset();
    resetDemoRuntimeContextForTests();
    process.env["SUPABASE_URL"] = "http://localhost:54321";
    process.env["SUPABASE_SERVICE_ROLE_KEY"] = "test-service-role-key";
  });

  it("supports multi-context runtime without destructive mutation", async () => {
    const initialState = await readWorkspaceState();
    expect(initialState["current_context_id"]).toBe("DEMO_RUN_0001");
    expect(initialState["runtime_status"]).toBe("EMPTY");

    const firstLoad = mockRes();
    await handleDemoLoadAtomic(mockReqRaw("{}", "/api/demo-load-atomic"), firstLoad.response);
    expect(firstLoad.state.statusCode).toBe(201);

    const afterFirstLoad = await readWorkspaceState();
    expect(afterFirstLoad["runtime_status"]).toBe("DEMO_LOADED");

    const duplicateLoad = mockRes();
    await handleDemoLoadAtomic(mockReqRaw("{}", "/api/demo-load-atomic"), duplicateLoad.response);
    expect(duplicateLoad.state.statusCode).toBe(409);

    const reset = mockRes();
    await handleDemoResetRuntime(mockReqRaw("{}", "/api/demo-reset-runtime"), reset.response);
    expect(reset.state.statusCode).toBe(200);
    const resetState = JSON.parse(reset.state.body) as Record<string, unknown>;
    expect(resetState["current_context_id"]).toBe("DEMO_RUN_0002");
    expect(resetState["runtime_status"]).toBe("EMPTY");

    const secondLoad = mockRes();
    await handleDemoLoadAtomic(mockReqRaw("{}", "/api/demo-load-atomic"), secondLoad.response);
    expect(secondLoad.state.statusCode).toBe(201);

    const afterSecondLoad = await readWorkspaceState();
    expect(afterSecondLoad["current_context_id"]).toBe("DEMO_RUN_0002");
    expect(afterSecondLoad["runtime_status"]).toBe("DEMO_LOADED");

    const allEdrsRes = mockRes();
    await handleGetAllEdrs(mockReqRaw("{}", "/api/edr"), allEdrsRes.response);
    const allEdrs = JSON.parse(allEdrsRes.state.body) as readonly Record<string, unknown>[];

    expect(allEdrs.length).toBe(10);
    const contextCounts = allEdrs.reduce<Record<string, number>>((acc, edr) => {
      const contextId = String(edr["demo_context_id"] ?? "");
      acc[contextId] = (acc[contextId] ?? 0) + 1;
      return acc;
    }, {});

    expect(contextCounts["DEMO_RUN_0001"]).toBe(5);
    expect(contextCounts["DEMO_RUN_0002"]).toBe(5);
  });
});
