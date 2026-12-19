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

  return { tables, idFieldByTable, reset, cloneTables, restoreTables };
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
  handleGetAllEdrs,
  handleGetAllCalculations,
  handleGetAllDeclarations,
  handleGetAllFilings,
  handleGetAllAuditPackages,
  handleGetAllDecisions,
} from "../../../src/api/routes.js";
import { resetDemoRuntimeContextForTests } from "../../../src/api/demo/buildDemoWorkspaceState.js";

function mockReqRaw(body: string, url = "/api/demo-load-atomic"): IncomingMessage {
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

async function readAllFromHandler(
  handler: (req: IncomingMessage, res: ServerResponse) => Promise<void>,
  url: string,
): Promise<readonly Record<string, unknown>[]> {
  const { response, state } = mockRes();
  await handler(mockReqRaw("{}", url), response);
  return JSON.parse(state.body) as readonly Record<string, unknown>[];
}

describe("demo-load-atomic integration", () => {
  beforeEach(() => {
    mockDb.reset();
    resetDemoRuntimeContextForTests();
    process.env["SUPABASE_URL"] = "http://localhost:54321";
    process.env["SUPABASE_SERVICE_ROLE_KEY"] = "test-service-role-key";
  });

  it("success path writes all six required streams", async () => {
    const { response, state } = mockRes();

    await handleDemoLoadAtomic(mockReqRaw("{}"), response);

    expect(state.statusCode).toBe(201);

    const [edrs, calculations, declarations, filings, audits, decisions] = await Promise.all([
      readAllFromHandler(handleGetAllEdrs, "/api/edr"),
      readAllFromHandler(handleGetAllCalculations, "/api/calculation"),
      readAllFromHandler(handleGetAllDeclarations, "/api/declaration"),
      readAllFromHandler(handleGetAllFilings, "/api/filing"),
      readAllFromHandler(handleGetAllAuditPackages, "/api/audit-package"),
      readAllFromHandler(handleGetAllDecisions, "/api/decision_log_entries"),
    ]);

    expect(edrs.length).toBe(5);
    expect(calculations.length).toBe(1);
    expect(declarations.length).toBe(1);
    expect(filings.length).toBe(1);
    expect(audits.length).toBe(1);
    expect(decisions.length).toBe(9);

    for (const stream of [edrs, calculations, declarations, filings, audits, decisions]) {
      for (const record of stream) {
        expect(record["demo_context_id"]).toBe("DEMO_RUN_0001");
      }
    }
  });

  it("rejects duplicate load attempt in same context without partial side effects", async () => {
    const first = mockRes();
    await handleDemoLoadAtomic(mockReqRaw("{}"), first.response);
    expect(first.state.statusCode).toBe(201);

    const beforeCounts = await Promise.all([
      readAllFromHandler(handleGetAllEdrs, "/api/edr"),
      readAllFromHandler(handleGetAllCalculations, "/api/calculation"),
      readAllFromHandler(handleGetAllDeclarations, "/api/declaration"),
      readAllFromHandler(handleGetAllFilings, "/api/filing"),
      readAllFromHandler(handleGetAllAuditPackages, "/api/audit-package"),
      readAllFromHandler(handleGetAllDecisions, "/api/decision_log_entries"),
    ]);

    const second = mockRes();
    await handleDemoLoadAtomic(mockReqRaw("{}"), second.response);

    expect(second.state.statusCode).toBe(409);
    expect(JSON.parse(second.state.body)).toEqual({
      error: {
        code: "DUPLICATE_RECORD_ID",
        message: "Record ID already exists",
        request_id: "REQ-UNSPECIFIED",
      },
    });

    const afterCounts = await Promise.all([
      readAllFromHandler(handleGetAllEdrs, "/api/edr"),
      readAllFromHandler(handleGetAllCalculations, "/api/calculation"),
      readAllFromHandler(handleGetAllDeclarations, "/api/declaration"),
      readAllFromHandler(handleGetAllFilings, "/api/filing"),
      readAllFromHandler(handleGetAllAuditPackages, "/api/audit-package"),
      readAllFromHandler(handleGetAllDecisions, "/api/decision_log_entries"),
    ]);

    expect(afterCounts.map((rows) => rows.length)).toEqual(beforeCounts.map((rows) => rows.length));
  });

  it("forced late-stage conflict rolls back and leaves no partial writes", async () => {
    mockDb.tables.filing_outputs.rows.push({
      insert_seq: 1,
      filing_id: "DEMO_RUN_0001::FO-00000000000000000000000000000001",
      payload_json_text: '{"filing_id":"FO-00000000000000000000000000000001"}',
      created_at_text: "2026-01-18T12:00:00Z",
      supersedes_record_id: null,
      superseded_at_text: null,
    });
    mockDb.tables.filing_outputs.nextSeq = 2;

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

    const [edrs, calculations, declarations, filings, audits, decisions] = await Promise.all([
      readAllFromHandler(handleGetAllEdrs, "/api/edr"),
      readAllFromHandler(handleGetAllCalculations, "/api/calculation"),
      readAllFromHandler(handleGetAllDeclarations, "/api/declaration"),
      readAllFromHandler(handleGetAllFilings, "/api/filing"),
      readAllFromHandler(handleGetAllAuditPackages, "/api/audit-package"),
      readAllFromHandler(handleGetAllDecisions, "/api/decision_log_entries"),
    ]);

    expect(edrs.length).toBe(0);
    expect(calculations.length).toBe(0);
    expect(declarations.length).toBe(0);
    expect(filings.length).toBe(1);
    expect(audits.length).toBe(0);
    expect(decisions.length).toBe(0);
  });
});
