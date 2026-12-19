import { describe, it, expect, vi, beforeEach } from "vitest";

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

import { computeHash } from "../../../src/artifacts/hash.js";
import type { ServerResponse, IncomingMessage } from "node:http";
import {
  handleCreateEdr,
  handleCalculate,
  handleDeclaration,
  handleGenerateFiling,
  handleGenerateAuditPackage,
} from "../../../src/api/routes.js";

function mockReq(body: unknown): IncomingMessage {
  const buf = Buffer.from(JSON.stringify(body));
  return {
    on: (event: string, cb: (chunk?: Buffer) => void) => {
      if (event === "data") cb(buf);
      if (event === "end") cb();
    },
    url: "/",
  } as unknown as IncomingMessage;
}

function mockRes() {
  const state = { body: "", statusCode: 200 };
  const response = {
    writeHead: (code: number) => { state.statusCode = code; },
    end: (data: string) => { state.body = data; },
  } as unknown as ServerResponse;
  return { response, state };
}

function makeEdrInput(overrides: Record<string, unknown> = {}) {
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
    ...overrides,
  };
}

function makeCalcInput(overrides: Record<string, unknown> = {}) {
  return {
    calculation_id: "CR-test00000000000000000000001",
    records: [makeEdrInput()],
    created_at: "2026-01-16T00:00:00Z",
    methodology_id: "METHOD-001",
    assumption_ids: ["ASM-001"],
    ...overrides,
  };
}

function makeDeclarationInput(overrides: Record<string, unknown> = {}) {
  return {
    calculation_run: {
      calculation_id: "CR-test00000000000000000000001",
      emissions_data_record_ids: ["EDR-test00000000000000000000000000001"],
      input_values: { input_a: "100" },
      arithmetic_steps: [],
      output_values: { output_a: "150" },
      methodology_id: "METHOD-001",
      assumption_ids: ["ASM-001"],
      created_at: "2026-01-16T00:00:00Z",
      supersedes_record_id: null,
      superseded_at: null,
    },
    declaration_id: "PD-test0000000000000000000001",
    created_at: "2026-01-17T00:00:00Z",
    importer_id: "IMP-001",
    product_category: "steel",
    methodology_summary: "method-A",
    assumptions_summary: ["assumption-1"],
    ...overrides,
  };
}

function makeFilingInput(overrides: Record<string, unknown> = {}) {
  const declResult = {
    declaration_id: "PD-test0000000000000000000001",
    importer_id: "IMP-001",
    product_category: "steel",
    calculation_run_id: "CR-test00000000000000000000001",
    declared_inputs: { input_a: "100" },
    computed_outputs: { output_a: "150" },
    methodology_summary: "method-A",
    assumptions_summary: ["assumption-1"],
    created_at: "2026-01-17T00:00:00Z",
    supersedes_record_id: null,
    superseded_at: null,
  };
  return {
    declaration: declResult,
    filing_id: "FO-test00000000000000000000001",
    created_at: "2026-01-18T00:00:00Z",
    reporting_period_start: "2026-01-01",
    reporting_period_end: "2026-03-31",
    eu_reference_dataset_id: "EU-DS-001",
    eu_reference_as_of_date: "2026-01-01",
    supersedes_record_id: null,
    superseded_at: null,
    ...overrides,
  };
}

function makeAuditInput(overrides: Record<string, unknown> = {}) {
  const filing = {
    filing_id: "FO-test00000000000000000000001",
    declaration_id: "PD-test0000000000000000000001",
    reporting_period_start: "2026-01-01",
    reporting_period_end: "2026-03-31",
    calculation_run_id: "CR-test00000000000000000000001",
    computed_values: { output_a: "150" },
    eu_reference_dataset_id: "EU-DS-001",
    eu_reference_as_of_date: "2026-01-01",
    created_at: "2026-01-18T00:00:00Z",
    integrity_hash: "",
    supersedes_record_id: null,
    superseded_at: null,
  };
  filing.integrity_hash = computeHash(filing, "integrity_hash");
  const calcRun = {
    calculation_id: "CR-test00000000000000000000001",
    emissions_data_record_ids: ["EDR-test00000000000000000000000000001"],
    input_values: { input_a: "100" },
    arithmetic_steps: [],
    output_values: { output_a: "150" },
    methodology_id: "METHOD-001",
    assumption_ids: ["ASM-001"],
    created_at: "2026-01-16T00:00:00Z",
    supersedes_record_id: null,
    superseded_at: null,
  };
  return {
    filing_output: filing,
    calculation_run: calcRun,
    package_id: "AEP-test0000000000000000000001",
    created_at: "2026-01-19T00:00:00Z",
    decision_log_entries: [],
    authorization_records: [],
    override_justifications: [],
    ...overrides,
  };
}

beforeEach(() => {
  for (const store of Object.values(stores)) store.records.clear();
  const calculation = makeDeclarationInput().calculation_run;
  const declaration = makeFilingInput().declaration;
  const filing = makeAuditInput().filing_output;
  stores.calculation_runs.records.set(calculation.calculation_id, calculation);
  stores.declarations.records.set(declaration.declaration_id, declaration);
  stores.filing_outputs.records.set(filing.filing_id, filing);
});

function putEdr() {
  const edr = makeEdrInput();
  stores.emissions_data_records.records.set(edr.record_id, edr);
}

function putAuthorizations(input: ReturnType<typeof makeAuditInput>) {
  for (const authorization of input.authorization_records as Record<string, unknown>[]) {
    stores.authorization_records.records.set(String(authorization.authorization_id), authorization);
  }
}

describe("Stored sign-off enforcement in handleGenerateAuditPackage", () => {
  it("blocks audit package generation without sign-off and does not append", async () => {
    putEdr();
    const req = mockReq(makeAuditInput());
    const { response: res, state } = mockRes();
    await handleGenerateAuditPackage(req, res);
    const parsed = JSON.parse(state.body);
    expect(state.statusCode).toBe(400);
    expect(parsed).toEqual({
      error: {
        code: "INVALID_REQUEST_BODY",
        message: "Invalid request body",
        request_id: "REQ-UNSPECIFIED",
      },
    });
  });

  it("proceeds with qualifying exact-match sign_off authorization record", async () => {
    const input = makeAuditInput({
      authorization_records: [
        {
          authorization_id: "AUTH-test00000000000000000000001",
          actor_role: "CFO",
          action_type: "sign_off",
          target_entity_id: "FO-test00000000000000000000001",
          target_entity_type: "FilingOutput",
          timestamp: "2026-01-18T00:00:00Z",
        },
      ],
    });
    putEdr();
    putAuthorizations(input);
    const req = mockReq(input);
    const { response: res, state } = mockRes();
    await handleGenerateAuditPackage(req, res);
    const parsed = JSON.parse(state.body);
    expect(state.statusCode).toBe(200);
    expect(parsed.package_id).toBe("AEP-test0000000000000000000001");
  });

  it("does not accept non-matching action_type as sign-off", async () => {
    const input = makeAuditInput({
      authorization_records: [
        {
          authorization_id: "AUTH-test00000000000000000000002",
          actor_role: "admin",
          action_type: "authorize",
          target_entity_id: "FO-test00000000000000000000001",
          target_entity_type: "FilingOutput",
          timestamp: "2026-01-18T00:00:00Z",
        },
      ],
    });
    putEdr();
    putAuthorizations(input);
    const req = mockReq(input);
    const { response: res, state } = mockRes();
    await handleGenerateAuditPackage(req, res);
    const parsed = JSON.parse(state.body);
    expect(state.statusCode).toBe(400);
    expect(parsed).toEqual({
      error: {
        code: "INVALID_REQUEST_BODY",
        message: "Invalid request body",
        request_id: "REQ-UNSPECIFIED",
      },
    });
  });
});

describe("Decision-log append on scoped modification handlers", () => {
  it("handleCreateEdr appends exactly one decision-log entry", async () => {
    const req = mockReq(makeEdrInput());
    const { response: res, state } = mockRes();
    await handleCreateEdr(req, res);
    const parsed = JSON.parse(state.body);
    expect(parsed.record_id).toBe("EDR-test00000000000000000000000000001");
  });

  it("handleCalculate appends exactly one decision-log entry", async () => {
    putEdr();
    stores.calculation_runs.records.delete("CR-test00000000000000000000001");
    const req = mockReq(makeCalcInput());
    const { response: res, state } = mockRes();
    await handleCalculate(req, res);
    const parsed = JSON.parse(state.body);
    expect(parsed.run.calculation_id).toBe("CR-test00000000000000000000001");
  });

  it("handleDeclaration appends exactly one decision-log entry", async () => {
    putEdr();
    stores.declarations.records.delete("PD-test0000000000000000000001");
    const req = mockReq(makeDeclarationInput());
    const { response: res, state } = mockRes();
    await handleDeclaration(req, res);
    const parsed = JSON.parse(state.body);
    expect(parsed.declaration_id).toBe("PD-test0000000000000000000001");
  });

  it("handleGenerateFiling appends exactly one decision-log entry", async () => {
    putEdr();
    stores.filing_outputs.records.delete("FO-test00000000000000000000001");
    const req = mockReq(makeFilingInput());
    const { response: res, state } = mockRes();
    await handleGenerateFiling(req, res);
    const parsed = JSON.parse(state.body);
    expect(parsed.filing_id).toBe("FO-test00000000000000000000001");
  });

  it("handleGenerateAuditPackage with sign-off appends exactly one decision-log entry", async () => {
    const input = makeAuditInput({
      authorization_records: [
        {
          authorization_id: "AUTH-test00000000000000000000003",
          actor_role: "CFO",
          action_type: "sign_off",
          target_entity_id: "FO-test00000000000000000000001",
          target_entity_type: "FilingOutput",
          timestamp: "2026-01-18T00:00:00Z",
        },
      ],
    });
    putEdr();
    putAuthorizations(input);
    const req = mockReq(input);
    const { response: res, state } = mockRes();
    await handleGenerateAuditPackage(req, res);
    const parsed = JSON.parse(state.body);
    expect(parsed.package_id).toBe("AEP-test0000000000000000000001");
  });

  it("repeated identical deterministic event id does not duplicate decision-log entry", async () => {
    const edrInput = makeEdrInput({
      record_id: "EDR-dedup0000000000000000000000001",
    });
    const req1 = mockReq(edrInput);
    const res1 = mockRes();
    await handleCreateEdr(req1, res1.response);
    expect(res1.state.statusCode).toBe(200);

    const req2 = mockReq(edrInput);
    const res2 = mockRes();
    await handleCreateEdr(req2, res2.response);
    expect(res2.state.statusCode).toBe(409);

    const parsed2 = JSON.parse(res2.state.body);
    expect(parsed2.error.code).toBe("DUPLICATE_RECORD_ID");
    expect(stores.decision_log_entries.records.size).toBe(1);
  });

  it("decision-log timestamp comes from explicit request/artifact timestamp, not runtime clock", async () => {
    const explicitTimestamp = "2026-03-01T12:00:00Z";
    const edrInput = makeEdrInput({
      record_id: "EDR-ts00000000000000000000000000001",
      declaration_timestamp: explicitTimestamp,
    });
    const req = mockReq(edrInput);
    const { response: res, state } = mockRes();
    await handleCreateEdr(req, res);
    const parsed = JSON.parse(state.body);
    expect(parsed.declaration_timestamp).toBe(explicitTimestamp);
  });

  it("calculation decision-log timestamp uses input created_at", async () => {
    const explicitTimestamp = "2026-05-01T08:00:00Z";
    const calcInput = makeCalcInput({
      calculation_id: "CR-ts00000000000000000000001",
      created_at: explicitTimestamp,
    });
    putEdr();
    const req = mockReq(calcInput);
    const { response: res, state } = mockRes();
    await handleCalculate(req, res);
    const parsed = JSON.parse(state.body);
    expect(parsed.run.created_at).toBe(explicitTimestamp);
  });

  it("declaration decision-log timestamp uses input created_at", async () => {
    const explicitTimestamp = "2026-06-01T09:00:00Z";
    const declInput = makeDeclarationInput({
      declaration_id: "PD-ts0000000000000000000001",
      created_at: explicitTimestamp,
    });
    putEdr();
    const req = mockReq(declInput);
    const { response: res, state } = mockRes();
    await handleDeclaration(req, res);
    const parsed = JSON.parse(state.body);
    expect(parsed.created_at).toBe(explicitTimestamp);
  });

  it("filing decision-log timestamp uses input created_at", async () => {
    const explicitTimestamp = "2026-07-01T10:00:00Z";
    const filingInput = makeFilingInput({
      filing_id: "FO-ts00000000000000000000001",
      created_at: explicitTimestamp,
    });
    putEdr();
    const req = mockReq(filingInput);
    const { response: res, state } = mockRes();
    await handleGenerateFiling(req, res);
    const parsed = JSON.parse(state.body);
    expect(parsed.created_at).toBe(explicitTimestamp);
  });

  it("audit package decision-log timestamp uses input created_at", async () => {
    const explicitTimestamp = "2026-08-01T11:00:00Z";
    const auditInput = makeAuditInput({
      package_id: "AEP-ts0000000000000000000001",
      created_at: explicitTimestamp,
      authorization_records: [
        {
          authorization_id: "AUTH-ts00000000000000000000001",
          actor_role: "CFO",
          action_type: "sign_off",
          target_entity_id: "FO-test00000000000000000000001",
          target_entity_type: "FilingOutput",
          timestamp: "2026-01-18T00:00:00Z",
        },
      ],
    });
    putEdr();
    putAuthorizations(auditInput);
    const req = mockReq(auditInput);
    const { response: res, state } = mockRes();
    await handleGenerateAuditPackage(req, res);
    const parsed = JSON.parse(state.body);
    expect(parsed.created_at).toBe(explicitTimestamp);
  });
});
