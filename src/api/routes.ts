import type { IncomingMessage, ServerResponse } from "node:http";
import type { BatchEdrRequest, BatchEdrResponse } from "./types.js";
import { routeCreateEDR } from "../orchestration/routeCreateEDR.js";
import { routeCalculate } from "../orchestration/routeCalculate.js";
import { routeGenerateDeclaration } from "../orchestration/routeGenerateDeclaration.js";
import { routeGenerateFiling } from "../orchestration/routeGenerateFiling.js";
import { routeGenerateAuditPackage } from "../orchestration/routeGenerateAuditPackage.js";
import { routeExport } from "../orchestration/routeExport.js";
import { routeRecordDecision, routeRecordAuthorization, routeRecordOverride } from "../orchestration/routeGovernance.js";
import { runFullPipeline } from "../orchestration/runFullPipeline.js";
import { SupabaseStore } from "./storage/SupabaseStore.js";
import { SupabaseAtomicDemoLoad } from "./storage/SupabaseAtomicDemoLoad.js";
import { buildDemoAtomicPayload, summarizeDemoAtomicPayload } from "./demo/buildDemoAtomicPayload.js";
import {
  advanceDemoContextId,
  buildDemoWorkspaceState,
  getCurrentDemoContextId,
  extractContextSequence,
  initializeDemoRuntimeContextSequence,
} from "./demo/buildDemoWorkspaceState.js";
import { canonicalize, computeHash } from "../artifacts/hash.js";
import { DecisionLogEntry } from "../entities/DecisionLogEntry.js";
import type { DemoWorkspaceStateResponse } from "./types.js";

const SIGN_OFF_ACTION_TYPE = "sign_off";

type ErrorCode =
  | "INVALID_JSON"
  | "INVALID_REQUEST_BODY"
  | "METHOD_NOT_ALLOWED"
  | "ROUTE_NOT_FOUND"
  | "DUPLICATE_RECORD_ID"
  | "STORAGE_ERROR"
  | "INTERNAL_ERROR";

class InvalidJsonError extends Error {
  constructor() {
    super("INVALID_JSON");
    this.name = "InvalidJsonError";
  }
}

class InvalidRequestBodyError extends Error {
  constructor() {
    super("INVALID_REQUEST_BODY");
    this.name = "InvalidRequestBodyError";
  }
}

type DecisionLogParams = {
  log_id: string;
  action_type: string;
  action_description: string;
  entity_reference_id: string;
  entity_reference_type: string;
  timestamp: string;
};

function buildDecisionLogEntry(params: DecisionLogParams): DecisionLogEntry {
  return new DecisionLogEntry({
    log_id: params.log_id as any,
    actor_role: "system",
    action_type: params.action_type,
    action_description: params.action_description,
    justification_text: null,
    entity_reference_id: params.entity_reference_id,
    entity_reference_type: params.entity_reference_type,
    timestamp: params.timestamp,
  });
}

function loggedRecord(record: object, decision: DecisionLogEntry) {
  return {
    record: record as Record<string, unknown>,
    decision: decision as unknown as Record<string, unknown>,
  };
}

function json(res: ServerResponse, data: unknown, status = 200): void {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

function statusForErrorCode(code: ErrorCode): number {
  switch (code) {
    case "INVALID_JSON":
    case "INVALID_REQUEST_BODY":
      return 400;
    case "METHOD_NOT_ALLOWED":
      return 405;
    case "ROUTE_NOT_FOUND":
      return 404;
    case "DUPLICATE_RECORD_ID":
      return 409;
    case "STORAGE_ERROR":
    case "INTERNAL_ERROR":
      return 500;
  }
}

function resolveRequestId(req: IncomingMessage): string {
  const raw = req.headers?.["x-request-id"];
  if (typeof raw === "string" && raw.trim().length > 0) {
    return raw;
  }
  if (Array.isArray(raw)) {
    const first = raw.find((value) => value.trim().length > 0);
    if (first) return first;
  }
  return "REQ-UNSPECIFIED";
}

function writeError(req: IncomingMessage, res: ServerResponse, code: ErrorCode, message: string): void {
  json(res, {
    error: {
      code,
      message,
      request_id: resolveRequestId(req),
    },
  }, statusForErrorCode(code));
}

function isStorageError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const message = err.message.toLowerCase();
  return (
    err.name === "StorageError"
    || message.includes("storage")
    || message.includes("supabase")
    || message.includes("database")
    || message.includes("connection")
    || message.includes("econn")
    || message.includes("enotfound")
  );
}

function isDuplicateRecordIdError(err: unknown): boolean {
  if (err instanceof Error) {
    const code = (err as { code?: unknown }).code;
    if (code === "23505") {
      return true;
    }
    return err.message.toLowerCase().includes("duplicate key value violates unique constraint");
  }

  if (typeof err === "object" && err !== null) {
    const code = (err as { code?: unknown }).code;
    const message = (err as { message?: unknown }).message;
    if (code === "23505") {
      return true;
    }
    if (typeof message === "string") {
      return message.toLowerCase().includes("duplicate key value violates unique constraint");
    }
  }

  return false;
}

function handleRouteError(req: IncomingMessage, res: ServerResponse, err: unknown): void {
  if (err instanceof InvalidJsonError) {
    writeError(req, res, "INVALID_JSON", "Invalid JSON");
    return;
  }
  if (err instanceof InvalidRequestBodyError) {
    writeError(req, res, "INVALID_REQUEST_BODY", "Invalid request body");
    return;
  }
  if (isDuplicateRecordIdError(err)) {
    writeError(req, res, "DUPLICATE_RECORD_ID", "Record ID already exists");
    return;
  }
  if (isStorageError(err)) {
    writeError(req, res, "STORAGE_ERROR", "Storage error");
    return;
  }
  writeError(req, res, "INTERNAL_ERROR", "Internal server error");
}

function assertObjectBody(input: unknown): asserts input is Record<string, unknown> {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new InvalidRequestBodyError();
  }
}

function assertRequiredStringFields(
  input: Record<string, unknown>,
  requiredFields: readonly string[],
): void {
  for (const field of requiredFields) {
    const value = input[field];
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new InvalidRequestBodyError();
    }
  }
}

function assertEmptyObjectBody(input: unknown): asserts input is Record<string, never> {
  assertObjectBody(input);
  if (Object.keys(input).length > 0) {
    throw new InvalidRequestBodyError();
  }
}

async function parseJsonBody(req: IncomingMessage): Promise<unknown> {
  const body = await readBody(req);
  try {
    return JSON.parse(body);
  } catch {
    throw new InvalidJsonError();
  }
}

function assertBatchEdrBody(input: unknown): asserts input is BatchEdrRequest {
  assertObjectBody(input);
  if (!Array.isArray(input["records"])) {
    throw new InvalidRequestBodyError();
  }
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8")));
    req.on("error", reject);
  });
}

const edrStore = new SupabaseStore<Record<string, unknown>>("emissions_data_records", "record_id");
const calculationRunStore = new SupabaseStore<Record<string, unknown>>("calculation_runs", "calculation_id");
const declarationStore = new SupabaseStore<Record<string, unknown>>("declarations", "declaration_id");
const filingOutputStore = new SupabaseStore<Record<string, unknown>>("filing_outputs", "filing_id");
const auditPackageStore = new SupabaseStore<Record<string, unknown>>("audit_evidence_packages", "package_id");
const decisionLogStore = new SupabaseStore<Record<string, unknown>>("decision_log_entries", "log_id");
const authorizationStore = new SupabaseStore<Record<string, unknown>>("authorization_records", "authorization_id");
const overrideStore = new SupabaseStore<Record<string, unknown>>("override_justification_records", "override_id");
const atomicDemoLoadStore = new SupabaseAtomicDemoLoad();

type DomainRecord = Record<string, unknown>;
type DomainStore = SupabaseStore<DomainRecord>;

async function resolveStored(store: DomainStore, id: unknown): Promise<DomainRecord> {
  if (typeof id !== "string" || id.length === 0) throw new InvalidRequestBodyError();
  const record = await store.getById(id);
  if (!record) throw new InvalidRequestBodyError();
  return record;
}

function requireExact(stored: unknown, supplied: unknown): void {
  if (canonicalize(stored) !== canonicalize(supplied)) throw new InvalidRequestBodyError();
}

async function resolveSubmitted(store: DomainStore, idField: string, value: unknown): Promise<DomainRecord> {
  assertObjectBody(value);
  const stored = await resolveStored(store, value[idField]);
  requireExact(stored, value);
  return stored;
}

async function resolveSubmittedList(store: DomainStore, idField: string, value: unknown): Promise<DomainRecord[]> {
  if (!Array.isArray(value)) throw new InvalidRequestBodyError();
  return Promise.all(value.map((item: unknown) => resolveSubmitted(store, idField, item)));
}

async function resolveRunEdrs(run: DomainRecord): Promise<DomainRecord[]> {
  const ids = run["emissions_data_record_ids"];
  if (!Array.isArray(ids)) throw new InvalidRequestBodyError();
  return Promise.all(ids.map((id: unknown) => resolveStored(edrStore, id)));
}

async function resolveFilingRun(filing: DomainRecord): Promise<DomainRecord> {
  const declaration = await resolveStored(declarationStore, filing["declaration_id"]);
  if (declaration["calculation_run_id"] !== filing["calculation_run_id"]) throw new InvalidRequestBodyError();
  const run = await resolveStored(calculationRunStore, filing["calculation_run_id"]);
  await resolveRunEdrs(run);
  return run;
}

const targetStores = new Map<string, DomainStore>([
  ["EmissionsDataRecord", edrStore],
  ["CalculationRun", calculationRunStore],
  ["CBAMProductDeclaration", declarationStore],
  ["FilingOutput", filingOutputStore],
  ["AuditEvidencePackage", auditPackageStore],
]);

async function resolveTarget(record: DomainRecord): Promise<DomainRecord> {
  const type = record["target_entity_type"];
  const targetStore = typeof type === "string" ? targetStores.get(type) : undefined;
  if (!targetStore) throw new InvalidRequestBodyError();
  return resolveStored(targetStore, record["target_entity_id"]);
}

async function requireGovernance(input: DomainRecord, filing: DomainRecord): Promise<void> {
  const authorizations = await resolveSubmittedList(authorizationStore, "authorization_id", input["authorization_records"]);
  if (!authorizations.some((record) => record["action_type"] === SIGN_OFF_ACTION_TYPE
    && record["target_entity_type"] === "FilingOutput"
    && record["target_entity_id"] === filing["filing_id"]
    && typeof record["actor_role"] === "string"
    && record["actor_role"].trim().length > 0
    && record["actor_role"].trim().toLowerCase() !== "system")) throw new InvalidRequestBodyError();

  await Promise.all(authorizations.map(resolveTarget));
  await resolveSubmittedList(decisionLogStore, "log_id", input["decision_log_entries"]);
  const overrides = await resolveSubmittedList(overrideStore, "override_id", input["override_justifications"]);
  await Promise.all(overrides.map(resolveTarget));
}

function requireHash(record: DomainRecord): void {
  if (record["integrity_hash"] !== computeHash(record, "integrity_hash")) throw new InvalidRequestBodyError();
}

async function requireExportPair(filing: DomainRecord, audit: DomainRecord): Promise<void> {
  const run = await resolveFilingRun(filing);
  if (audit["filing_output_id"] !== filing["filing_id"] || audit["calculation_run_id"] !== run["calculation_id"]) {
    throw new InvalidRequestBodyError();
  }
  requireExact(run["emissions_data_record_ids"], audit["emissions_data_record_ids"]);
  requireHash(filing);
  requireHash(audit);
  await requireGovernance(audit, filing);
}

async function requireCorrection(record: DomainRecord, store: DomainStore, idField: string): Promise<void> {
  const predecessorId = record["supersedes_record_id"];
  const timestamp = record["superseded_at"];
  if (predecessorId === null && timestamp === null) return;
  if (predecessorId === record[idField] ||
      typeof timestamp !== "string" ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(timestamp) ||
      !Number.isFinite(Date.parse(timestamp))) throw new InvalidRequestBodyError();
  if (new Date(timestamp).toISOString().slice(0, 19) !== timestamp.slice(0, 19)) {
    throw new InvalidRequestBodyError();
  }
  if (typeof predecessorId !== "string" || predecessorId.length === 0) throw new InvalidRequestBodyError();
  const predecessor = await store.getById(predecessorId, { demoContextId: record["demo_context_id"] });
  if (!predecessor) throw new InvalidRequestBodyError();
}

function extractMaxSequenceFromRecords(allRecordSets: readonly (readonly Record<string, unknown>[])[]): number {
  let maxSequence = 0;
  for (const records of allRecordSets) {
    for (const record of records) {
      const contextId = typeof record["demo_context_id"] === "string" ? record["demo_context_id"] as string : null;
      if (!contextId) continue;
      const seq = extractContextSequence(contextId);
      if (seq !== null && seq > maxSequence) {
        maxSequence = seq;
      }
    }
  }
  return maxSequence;
}

export async function initializeDemoRuntime(): Promise<void> {
  try {
    const [edrs, calculations, declarations, filings, audits, decisions] = await Promise.all([
      edrStore.getAll(),
      calculationRunStore.getAll(),
      declarationStore.getAll(),
      filingOutputStore.getAll(),
      auditPackageStore.getAll(),
      decisionLogStore.getAll(),
    ]);

    const maxSequence = extractMaxSequenceFromRecords([edrs, calculations, declarations, filings, audits, decisions]);
    initializeDemoRuntimeContextSequence(maxSequence > 0 ? maxSequence : 1);
  } catch {
    initializeDemoRuntimeContextSequence(1);
  }
}

async function buildCurrentDemoWorkspaceState(currentContextId: string): Promise<DemoWorkspaceStateResponse> {
  const [edrs, calculations, declarations, filings, audits, decisions] = await Promise.all([
    edrStore.getAll(),
    calculationRunStore.getAll(),
    declarationStore.getAll(),
    filingOutputStore.getAll(),
    auditPackageStore.getAll(),
    decisionLogStore.getAll(),
  ]);

  return buildDemoWorkspaceState({
    currentContextId,
    emissions_data_records: edrs,
    calculation_runs: calculations,
    declarations,
    filing_outputs: filings,
    audit_evidence_packages: audits,
    decision_log_entries: decisions,
  });
}

export async function handleBatchEdr(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const input = await parseJsonBody(req);
    assertBatchEdrBody(input);
    const entries: ReturnType<typeof loggedRecord>[] = [];
    for (const record of input.records) {
      const edr = routeCreateEDR(record as unknown as Parameters<typeof routeCreateEDR>[0]);
      await requireCorrection(edr as unknown as DomainRecord, edrStore, "record_id");
      if (!edr.declaration_timestamp) {
        throw new Error(`Missing declaration_timestamp for batch EDR ${edr.record_id}`);
      }
      const dleLogId = `DLE-edr-${edr.record_id}` as any;
      const dle = buildDecisionLogEntry({
        log_id: dleLogId,
        action_type: "create_edr",
        action_description: "EDR record created",
        entity_reference_id: edr.record_id,
        entity_reference_type: "EmissionsDataRecord",
        timestamp: edr.declaration_timestamp,
      });
      entries.push(loggedRecord(edr, dle));
    }
    await edrStore.appendWithDecisions(entries, decisionLogStore);
    const created = entries.map(({ record }) => record["record_id"] as string);
    const response: BatchEdrResponse = { count: created.length, created };
    json(res, response, 201);
  } catch (e) {
    handleRouteError(req, res, e);
  }
}

export async function handleCreateEdr(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const input = await parseJsonBody(req);
    assertObjectBody(input);
    const edr = routeCreateEDR(input as unknown as Parameters<typeof routeCreateEDR>[0]);
    await requireCorrection(edr as unknown as DomainRecord, edrStore, "record_id");
    const dleLogId = `DLE-edr-${edr.record_id}` as any;
    const dle = buildDecisionLogEntry({
      log_id: dleLogId,
      action_type: "create_edr",
      action_description: "EDR record created",
      entity_reference_id: edr.record_id,
      entity_reference_type: "EmissionsDataRecord",
      timestamp: edr.declaration_timestamp,
    });
    await edrStore.appendWithDecisions([loggedRecord(edr, dle)], decisionLogStore);
    json(res, edr);
  } catch (e) {
    handleRouteError(req, res, e);
  }
}

export async function handleGetAllEdrs(_req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  json(res, await edrStore.getAll());
}

export async function handleGetEdrById(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  const id = req.url?.split("/").pop() ?? "";
  const record = await edrStore.getById(id);
  if (!record) {
    writeError(req, res, "ROUTE_NOT_FOUND", "Route not found");
    return;
  }
  json(res, record);
}

export async function handleCalculate(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const input = await parseJsonBody(req);
    assertObjectBody(input);
    const records = await resolveSubmittedList(edrStore, "record_id", input["records"]);
    const result = routeCalculate({ ...input, records } as unknown as Parameters<typeof routeCalculate>[0]);
    await requireCorrection(result.run as unknown as DomainRecord, calculationRunStore, "calculation_id");
    const dleLogId = `DLE-calc-${result.run.calculation_id}` as any;
    const dle = buildDecisionLogEntry({
      log_id: dleLogId,
      action_type: "calculate",
      action_description: "Calculation run completed",
      entity_reference_id: result.run.calculation_id,
      entity_reference_type: "CalculationRun",
      timestamp: result.run.created_at,
    });
    await calculationRunStore.appendWithDecisions([loggedRecord(result.run, dle)], decisionLogStore);
    json(res, result);
  } catch (e) {
    handleRouteError(req, res, e);
  }
}

export async function handleGetAllCalculations(_req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  json(res, await calculationRunStore.getAll());
}

export async function handleGetCalculationById(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  const id = req.url?.split("/").pop() ?? "";
  const record = await calculationRunStore.getById(id);
  if (!record) {
    writeError(req, res, "ROUTE_NOT_FOUND", "Route not found");
    return;
  }
  json(res, record);
}

export async function handleDeclaration(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const input = await parseJsonBody(req);
    assertObjectBody(input);
    const run = await resolveSubmitted(calculationRunStore, "calculation_id", input["calculation_run"]);
    await resolveRunEdrs(run);
    const result = routeGenerateDeclaration({ ...input, calculation_run: run } as unknown as Parameters<typeof routeGenerateDeclaration>[0]);
    await requireCorrection(result as unknown as DomainRecord, declarationStore, "declaration_id");
    const dleLogId = `DLE-decl-${result.declaration_id}` as any;
    const dle = buildDecisionLogEntry({
      log_id: dleLogId,
      action_type: "generate_declaration",
      action_description: "Declaration generated",
      entity_reference_id: result.declaration_id,
      entity_reference_type: "CBAMProductDeclaration",
      timestamp: result.created_at,
    });
    await declarationStore.appendWithDecisions([loggedRecord(result, dle)], decisionLogStore);
    json(res, result);
  } catch (e) {
    handleRouteError(req, res, e);
  }
}

export async function handleGetAllDeclarations(_req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  json(res, await declarationStore.getAll());
}

export async function handleGetDeclarationById(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  const id = req.url?.split("/").pop() ?? "";
  const record = await declarationStore.getById(id);
  if (!record) {
    writeError(req, res, "ROUTE_NOT_FOUND", "Route not found");
    return;
  }
  json(res, record);
}

export async function handleGenerateFiling(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const input = await parseJsonBody(req);
    assertObjectBody(input);
    const declaration = await resolveSubmitted(declarationStore, "declaration_id", input["declaration"]);
    const run = await resolveStored(calculationRunStore, declaration["calculation_run_id"]);
    await resolveRunEdrs(run);
    const result = routeGenerateFiling({ ...input, declaration } as unknown as Parameters<typeof routeGenerateFiling>[0]);
    await requireCorrection(result as unknown as DomainRecord, filingOutputStore, "filing_id");
    const dleLogId = `DLE-filing-${result.filing_id}` as any;
    const dle = buildDecisionLogEntry({
      log_id: dleLogId,
      action_type: "generate_filing",
      action_description: "Filing output generated",
      entity_reference_id: result.filing_id,
      entity_reference_type: "FilingOutput",
      timestamp: result.created_at,
    });
    await filingOutputStore.appendWithDecisions([loggedRecord(result, dle)], decisionLogStore);
    json(res, result);
  } catch (e) {
    handleRouteError(req, res, e);
  }
}

export async function handleGetAllFilings(_req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  json(res, await filingOutputStore.getAll());
}

export async function handleGetFilingById(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  const id = req.url?.split("/").pop() ?? "";
  const record = await filingOutputStore.getById(id);
  if (!record) {
    writeError(req, res, "ROUTE_NOT_FOUND", "Route not found");
    return;
  }
  json(res, record);
}

export async function handleGenerateAuditPackage(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const input = await parseJsonBody(req);
    assertObjectBody(input);
    const filing = await resolveSubmitted(filingOutputStore, "filing_id", input["filing_output"]);
    const run = await resolveFilingRun(filing);
    requireExact(run, input["calculation_run"]);
    requireHash(filing);
    await requireGovernance(input, filing);
    const result = routeGenerateAuditPackage({ ...input, filing_output: filing, calculation_run: run } as unknown as Parameters<typeof routeGenerateAuditPackage>[0]);
    await requireCorrection(result as unknown as DomainRecord, auditPackageStore, "package_id");
    const dleLogId = `DLE-audit-${result.package_id}` as any;
    const dle = buildDecisionLogEntry({
      log_id: dleLogId,
      action_type: "generate_audit_package",
      action_description: "Audit package generated",
      entity_reference_id: result.package_id,
      entity_reference_type: "AuditEvidencePackage",
      timestamp: result.created_at,
    });
    await auditPackageStore.appendWithDecisions([loggedRecord(result, dle)], decisionLogStore);
    json(res, result);
  } catch (e) {
    handleRouteError(req, res, e);
  }
}

export async function handleGetAllAuditPackages(_req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  json(res, await auditPackageStore.getAll());
}

export async function handleGetAuditPackageById(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  const id = req.url?.split("/").pop() ?? "";
  const record = await auditPackageStore.getById(id);
  if (!record) {
    writeError(req, res, "ROUTE_NOT_FOUND", "Route not found");
    return;
  }
  json(res, record);
}

export async function handleExport(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const input = await parseJsonBody(req);
    assertObjectBody(input);
    const filing = await resolveSubmitted(filingOutputStore, "filing_id", input["filing_output"]);
    const audit = await resolveSubmitted(auditPackageStore, "package_id", input["audit_package"]);
    await requireExportPair(filing, audit);
    const result = routeExport({ filing_output: filing, audit_package: audit } as unknown as Parameters<typeof routeExport>[0]);
    json(res, result);
  } catch (e) {
    handleRouteError(req, res, e);
  }
}

export async function handleFullPipeline(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const input = await parseJsonBody(req);
    assertObjectBody(input);
    const filing = await resolveStored(filingOutputStore, input["filing_id"]);
    const run = await resolveFilingRun(filing);
    const declaration = await resolveStored(declarationStore, filing["declaration_id"]);
    const edrs = await resolveRunEdrs(run);
    const audit = await resolveStored(auditPackageStore, input["audit_package_id"]);
    await requireExportPair(filing, audit);
    await requireGovernance(input, filing);
    if (!Array.isArray(input["edr_entries"])) throw new InvalidRequestBodyError();
    const result = runFullPipeline(input as unknown as Parameters<typeof runFullPipeline>[0]);
    requireExact(edrs, result.edrs);
    requireExact(run, result.calculation_result.run);
    requireExact(declaration, result.declaration);
    requireExact(filing, result.filing_output);
    requireExact(audit, result.audit_package);
    json(res, result);
  } catch (e) {
    handleRouteError(req, res, e);
  }
}

export async function handleDemoLoadAtomic(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const input = await parseJsonBody(req);
    assertEmptyObjectBody(input);
    const currentContextId = getCurrentDemoContextId();
    const state = await buildCurrentDemoWorkspaceState(currentContextId);
    if (state.runtime_status === "DEMO_LOADED") {
      writeError(req, res, "DUPLICATE_RECORD_ID", "Record ID already exists");
      return;
    }
    const payload = buildDemoAtomicPayload(currentContextId);
    await atomicDemoLoadStore.executeAtomicDemoLoad(payload);
    json(res, summarizeDemoAtomicPayload(payload), 201);
  } catch (e) {
    handleRouteError(req, res, e);
  }
}

export async function handleGetDemoWorkspaceState(_req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const currentContextId = getCurrentDemoContextId();
    const state = await buildCurrentDemoWorkspaceState(currentContextId);
    json(res, state);
  } catch (e) {
    handleRouteError(_req, res, e);
  }
}

export async function handleDemoResetRuntime(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const input = await parseJsonBody(req);
    assertEmptyObjectBody(input);
    const currentContextId = advanceDemoContextId();
    const state = await buildCurrentDemoWorkspaceState(currentContextId);
    json(res, state);
  } catch (e) {
    handleRouteError(req, res, e);
  }
}

export async function handleExportZip(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const url = new URL(req.url ?? "/", "http://localhost");
    const filingId = url.searchParams.get("filing_id");
    const auditId = url.searchParams.get("audit_package_id");

    let filing: Record<string, unknown> | undefined;
    let audit: Record<string, unknown> | undefined;

    if (filingId) {
      filing = await filingOutputStore.getById(filingId);
    } else {
      const all = await filingOutputStore.getAll();
      filing = all.length > 0 ? all[all.length - 1] : undefined;
    }

    if (auditId) {
      audit = await auditPackageStore.getById(auditId);
    } else {
      const all = await auditPackageStore.getAll();
      audit = all.length > 0 ? all[all.length - 1] : undefined;
    }

    if (!filing || !audit) {
      writeError(req, res, "INVALID_REQUEST_BODY", "Invalid request body");
      return;
    }

    await requireExportPair(filing, audit);
    const result = routeExport({ filing_output: filing, audit_package: audit } as unknown as Parameters<typeof routeExport>[0]);

    res.writeHead(200, {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="lexcarb_export_package.zip"',
    });
    res.end(Buffer.from(result.combined_zip));
  } catch (e) {
    handleRouteError(req, res, e);
  }
}

export async function handleRecordDecision(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const input = await parseJsonBody(req);
    assertObjectBody(input);
    assertRequiredStringFields(input, [
      "log_id",
      "action_type",
      "actor_role",
      "action_description",
      "timestamp",
    ]);
    const record = routeRecordDecision(input as unknown as Parameters<typeof routeRecordDecision>[0]);
    if (record.actor_role.trim().toLowerCase() === "system" || record.log_id.startsWith("DLE-")) {
      throw new InvalidRequestBodyError();
    }
    if (record.entity_reference_id != null || record.entity_reference_type != null) {
      await resolveTarget({
        target_entity_id: record.entity_reference_id,
        target_entity_type: record.entity_reference_type,
      });
    }
    await decisionLogStore.append(record as unknown as Record<string, unknown>);
    json(res, record);
  } catch (e) {
    handleRouteError(req, res, e);
  }
}

export async function handleRecordAuthorization(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const input = await parseJsonBody(req);
    assertObjectBody(input);
    assertRequiredStringFields(input, [
      "authorization_id",
      "actor_role",
      "action_type",
      "target_entity_id",
      "target_entity_type",
      "timestamp",
    ]);
    const record = routeRecordAuthorization(input as unknown as Parameters<typeof routeRecordAuthorization>[0]);
    await resolveTarget(record as unknown as DomainRecord);
    const decision = buildDecisionLogEntry({
      log_id: `DLE-authorization-${record.authorization_id}`,
      action_type: "record_authorization",
      action_description: "Authorization recorded",
      entity_reference_id: record.authorization_id,
      entity_reference_type: "AuthorizationRecord",
      timestamp: record.timestamp,
    });
    await authorizationStore.appendWithDecisions([loggedRecord(record, decision)], decisionLogStore);
    json(res, record);
  } catch (e) {
    handleRouteError(req, res, e);
  }
}

export async function handleGetAllDecisions(_req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  json(res, await decisionLogStore.getAll());
}

export async function handleGetAllAuthorizations(_req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  json(res, await authorizationStore.getAll());
}

export async function handleGetAllOverrides(_req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  json(res, await overrideStore.getAll());
}

export async function handleRecordOverride(req: import("node:http").IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const input = await parseJsonBody(req);
    assertObjectBody(input);
    assertRequiredStringFields(input, [
      "override_id",
      "actor_role",
      "justification_text",
      "target_entity_id",
      "target_entity_type",
      "timestamp",
    ]);
    const record = routeRecordOverride(input as unknown as Parameters<typeof routeRecordOverride>[0]);
    await resolveTarget(record as unknown as DomainRecord);
    const decision = buildDecisionLogEntry({
      log_id: `DLE-override-${record.override_id}`,
      action_type: "record_override",
      action_description: "Override recorded",
      entity_reference_id: record.override_id,
      entity_reference_type: "OverrideJustificationRecord",
      timestamp: record.timestamp,
    });
    await overrideStore.appendWithDecisions([loggedRecord(record, decision)], decisionLogStore);
    json(res, record);
  } catch (e) {
    handleRouteError(req, res, e);
  }
}
